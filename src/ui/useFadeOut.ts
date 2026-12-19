import { useEffect, useRef, useState } from "react";
import { FADE_MS } from "./tokens";

/**
 * Keeps the last non-null `value` around for `FADE_MS` after it turns null, so an overlay can fade out instead of vanishing
 * (its content usually comes from state that is already gone). Render `shown` while it is non-null; pass `leaving` and `onGone`
 * to `OverlayCard`. A new non-null value during the fade cancels it. Appearing stays instant on purpose.
 */
export function useFadeOut<T>(value: T | null): { shown: T | null; leaving: boolean; onGone: () => void } {
  const last = useRef<T | null>(null);
  const gone = useRef(true);
  const [, bump] = useState(0);
  if (value != null) {
    last.current = value;
    gone.current = false;
  }
  const shown = value ?? (gone.current ? null : last.current);
  const leaving = value == null && shown != null;
  const onGone = () => {
    if (gone.current) return;
    gone.current = true;
    bump((n) => n + 1);
  };
  // Safety net in case the animation never ends (element not rendered, window hidden): do not keep a ghost card.
  useEffect(() => {
    if (!leaving) return;
    const timer = window.setTimeout(onGone, FADE_MS + 250);
    return () => window.clearTimeout(timer);
  }, [leaving]);
  return { shown, leaving, onGone };
}
