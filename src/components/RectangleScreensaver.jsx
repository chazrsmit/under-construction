import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import "./rectangle-screensaver.css";

// Positions and dimensions in viewport percentages, based on the mockup.
const rectangles = [
  [1.25, 3, 9.1, 12.5], [1.25, 15.5, 5, 14.5],
  [21.1, 17.5, 8.1, 22.2], [49.3, 5.2, 18.7, 12.2],
  [49.3, 17.4, 15.5, 5.4], [38.9, 38.3, 10.4, 6.4],
  [68, 92.4, 17, 7.6],
];
const IDLE_MS = 5000;
export default function RectangleScreensaver({ enabled, routeKey }) {
  const [visible, setVisible] = useState(false);
  useEffect(() => {
    let timer;
    const blocked = () => Boolean(document.querySelector(".navigation-overlay"));
    const reset = () => {
      clearTimeout(timer);
      setVisible(false);
      if (enabled && !blocked() && !document.hidden) {
        timer = setTimeout(() => { if (!blocked() && !document.hidden) setVisible(true); }, IDLE_MS);
      }
    };
    const events = ["pointermove", "pointerdown", "keydown", "wheel", "touchstart", "focusin"];
    events.forEach(event => window.addEventListener(event, reset, { passive: true }));
    document.addEventListener("visibilitychange", reset);
    // Watch only changes in overlay presence, not animation/cursor DOM updates.
    let wasBlocked = blocked();
    const observer = new MutationObserver(() => {
      const nowBlocked = blocked();
      if (nowBlocked !== wasBlocked) { wasBlocked = nowBlocked; reset(); }
    });
    observer.observe(document.body, { childList: true });
    reset();
    return () => {
      clearTimeout(timer);
      observer.disconnect();
      events.forEach(event => window.removeEventListener(event, reset));
      document.removeEventListener("visibilitychange", reset);
    };
  }, [enabled, routeKey]);
  return createPortal(<div className={`portfolio-screensaver ${enabled && visible ? "is-visible" : ""}`} aria-hidden="true">
    {rectangles.map(([x, y, width, height], i) => <span key={i} style={{ left: `${x}%`, top: `${y}%`, width: `${width}%`, height: `${height}%` }} />)}
  </div>, document.body);
}
