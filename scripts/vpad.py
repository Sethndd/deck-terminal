#!/usr/bin/env python3
"""Virtual Xbox-style gamepad over raw /dev/uinput (no sudo needed: ACL grants user deck rw).

  vpad.py serve                 run the device (foreground; the pad exists only while this runs)
  vpad.py tap A [ms]            press+release (default 80 ms)
  vpad.py hold B 1.2            press, wait seconds, release
  vpad.py down A | up A         raw press / release
  vpad.py trig L2 1.0           trigger 0..1 (use 0 to release)
  vpad.py stick L 0.0 -1.0      stick x y in -1..1 (y=-1 is up)
  vpad.py seq "tap A;wait 0.3;hold B 1.2"   several commands in one go

Buttons: A B X Y L1 R1 SELECT START MODE L3 R3, D-pad: UP DOWN LEFT RIGHT.
"""
import os, socket, struct, sys, time, fcntl

SOCK = f"/run/user/{os.getuid()}/vpad.sock"
EV_SYN, EV_KEY, EV_ABS = 0, 1, 3
BTN = {"A": 304, "B": 305, "X": 307, "Y": 308, "L1": 310, "R1": 311, "SELECT": 314,
       "START": 315, "MODE": 316, "L3": 317, "R3": 318}
HAT = {"UP": (17, -1), "DOWN": (17, 1), "LEFT": (16, -1), "RIGHT": (16, 1)}
ABS_X, ABS_Y, ABS_Z, ABS_RX, ABS_RY, ABS_RZ, ABS_HAT0X, ABS_HAT0Y = 0, 1, 2, 3, 4, 5, 16, 17
UI_SET_EVBIT, UI_SET_KEYBIT, UI_SET_ABSBIT, UI_DEV_CREATE, UI_DEV_DESTROY = 0x40045564, 0x40045565, 0x40045567, 0x5501, 0x5502


def create():
    fd = os.open("/dev/uinput", os.O_WRONLY | os.O_NONBLOCK)
    for t in (EV_KEY, EV_ABS):
        fcntl.ioctl(fd, UI_SET_EVBIT, t)
    for c in BTN.values():
        fcntl.ioctl(fd, UI_SET_KEYBIT, c)
    absmin, absmax = [0] * 64, [0] * 64
    for a in (ABS_X, ABS_Y, ABS_RX, ABS_RY):
        fcntl.ioctl(fd, UI_SET_ABSBIT, a); absmin[a], absmax[a] = -32768, 32767
    for a in (ABS_Z, ABS_RZ):
        fcntl.ioctl(fd, UI_SET_ABSBIT, a); absmin[a], absmax[a] = 0, 255
    for a in (ABS_HAT0X, ABS_HAT0Y):
        fcntl.ioctl(fd, UI_SET_ABSBIT, a); absmin[a], absmax[a] = -1, 1
    # legacy struct uinput_user_dev: name[80], id{bustype,vendor,product,version}, ff_effects_max, abs arrays
    dev = struct.pack("80sHHHHi", b"Microsoft X-Box 360 pad", 0x03, 0x045E, 0x028E, 0x0110, 0)
    dev += struct.pack("64i", *absmax) + struct.pack("64i", *absmin) + struct.pack("64i", *([0] * 64)) + struct.pack("64i", *([0] * 64))
    os.write(fd, dev)
    fcntl.ioctl(fd, UI_DEV_CREATE)
    return fd


def emit(fd, etype, code, value):
    now = time.time()
    os.write(fd, struct.pack("llHHi", int(now), int((now % 1) * 1e6), etype, code, value))
    os.write(fd, struct.pack("llHHi", int(now), int((now % 1) * 1e6), EV_SYN, 0, 0))


def run(fd, line):
    for cmd in line.split(";"):
        p = cmd.split()
        if not p:
            continue
        op, args = p[0], p[1:]
        name = args[0].upper() if args else ""
        if op == "wait":
            time.sleep(float(args[0]))
        elif op in ("down", "up", "tap", "hold"):
            press = 1 if op != "up" else 0
            def set_(v):
                if name in BTN: emit(fd, EV_KEY, BTN[name], v)
                elif name in HAT: emit(fd, EV_ABS, HAT[name][0], HAT[name][1] if v else 0)
                else: raise ValueError(f"unknown button {name}")
            if op in ("down", "up"): set_(press)
            else:
                set_(1)
                time.sleep((float(args[1]) / 1000 if op == "tap" and len(args) > 1 else 0.08) if op == "tap" else float(args[1]))
                set_(0)
        elif op == "trig":
            code = ABS_Z if name == "L2" else ABS_RZ
            emit(fd, EV_ABS, code, int(float(args[1]) * 255))
        elif op == "stick":
            cx, cy = (ABS_X, ABS_Y) if name == "L" else (ABS_RX, ABS_RY)
            emit(fd, EV_ABS, cx, int(float(args[1]) * 32767)); emit(fd, EV_ABS, cy, int(float(args[2]) * 32767))
        else:
            raise ValueError(f"unknown command {op}")


def serve():
    fd = create()
    time.sleep(1)
    if os.path.exists(SOCK): os.unlink(SOCK)
    s = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM); s.bind(SOCK); s.listen(4)
    print("vpad ready", flush=True)
    try:
        while True:
            c, _ = s.accept()
            data = c.recv(4096).decode().strip()
            try: run(fd, data); c.sendall(b"ok\n")
            except Exception as e: c.sendall(f"error: {e}\n".encode())
            c.close()
    finally:
        fcntl.ioctl(fd, UI_DEV_DESTROY); os.unlink(SOCK)


if __name__ == "__main__":
    if len(sys.argv) < 2: sys.exit(__doc__)
    if sys.argv[1] == "serve": serve()
    else:
        line = sys.argv[2] if sys.argv[1] == "seq" else " ".join(sys.argv[1:])
        c = socket.socket(socket.AF_UNIX, socket.SOCK_STREAM); c.connect(SOCK); c.sendall(line.encode())
        print(c.recv(4096).decode().strip())
