import { useEffect, useRef, useState } from "react";
import { OverlayCard, positionStyle } from "../ui/OverlayCard";
import { color, fontSize } from "../ui/tokens";
import { useFadeOut } from "../ui/useFadeOut";
import { ToastMsg, currentToast, subscribeToast } from "./toast";

/** Shows the latest `showToast` message for its duration. The timer runs in the page's own window. */
export function Toast() {
  const [msg, setMsg] = useState<ToastMsg | null>(currentToast);
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => subscribeToast(setMsg), []);
  useEffect(() => {
    if (!msg) return;
    const win = ref.current?.ownerDocument.defaultView ?? window;
    const timer = win.setTimeout(() => setMsg((cur) => (cur?.id === msg.id ? null : cur)), msg.ms);
    return () => win.clearTimeout(timer);
  }, [msg]);
  const fade = useFadeOut(msg);
  if (!fade.shown) return null;
  return (
    <div ref={ref}>
      <OverlayCard leaving={fade.leaving} onGone={fade.onGone} style={{ ...positionStyle("bottom-center"), padding: "8px 14px", color: color.text, fontSize: fontSize.overlay, lineHeight: 1.3, fontWeight: 600 }}>
        {fade.shown.text}
      </OverlayCard>
    </div>
  );
}
