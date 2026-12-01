import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import "./rectangle-screensaver.css";

const IDLE_MS = 2000;
export default function RectangleScreensaver({ enabled, routeKey, projectHovered = false }) {
  const [visible, setVisible] = useState(false);
  const [geometry, setGeometry] = useState({});
  useEffect(() => {
    const title = document.querySelector('.table-mode .table-site-name');
    const about = document.querySelector('.table-mode .table-about');
    const contact = document.querySelector('.table-mode .table-contact');
    if (!title || !about || !contact) return;
    const measure = () => {
      const t = title.getBoundingClientRect(), a = about.getBoundingClientRect();
      const next = contact.getBoundingClientRect().left - window.innerWidth * .148;
      setGeometry({ '--ss-title-left': `${t.left}px`, '--ss-title-width': `${t.width}px`, '--ss-about-left': `${a.left}px`, '--ss-about-width': `${a.width}px`, '--ss-next-left': `${Math.max(a.right, next)}px` });
    };
    const observer = new ResizeObserver(measure);
    [title, about, contact].forEach(el => observer.observe(el));
    window.addEventListener('resize', measure);
    measure();
    return () => { observer.disconnect(); window.removeEventListener('resize', measure); };
  }, [enabled, routeKey]);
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
  return createPortal(<div className={`portfolio-screensaver ${enabled && (visible || projectHovered) ? "is-visible" : ""}`} aria-hidden="true" style={geometry}>
    {["title", "about", "bridge", "right", "bottom"].map(name => <span key={name} className={`ss-${name}`} />)}
  </div>, document.body);
}
