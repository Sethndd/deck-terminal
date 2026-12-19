import { useEffect, useRef, useState } from "react";
import { OverlayCard, positionStyle } from "../ui/OverlayCard";
import { color, fontSize } from "../ui/tokens";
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
  if (!msg) return null;
  return (
    <div ref={ref}>
      <OverlayCard style={{ ...positionStyle("bottom-center"), padding: "8px 14px", color: color.text, fontSize: fontSize.overlay, lineHeight: 1.3, fontWeight: 600 }}>
        {msg.text}
      </OverlayCard>
    </div>
  );
}
