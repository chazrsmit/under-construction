import { useEffect, useLayoutEffect, useState, useRef, useId } from "react";
import { createPortal } from "react-dom";
import "./rectangle-screensaver.css";

const IDLE_MS = 5000;
export default function RectangleScreensaver({ enabled, routeKey, projectHovered = false, idleEnabled = true }) {
  const reactId = useId();
  const maskId = `hover-cutouts-${reactId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const svgRef = useRef(null);
  const cutsRef = useRef(null);
  const [hasCuts, setHasCuts] = useState(false);
  // Cut only the revealed portion of each label out of the SVG itself.
  useEffect(() => {
    const cuts = cutsRef.current;
    if (!cuts) return;
    cuts.replaceChildren();
    if (!enabled) { setHasCuts(false); return; }
    let frame;
    const update = () => {
      const svg = svgRef.current;
      if (!svg) { frame = requestAnimationFrame(update); return; }
      const bounds = svg.getBoundingClientRect();
      const labels = idleEnabled ? [] : document.querySelectorAll('.project-hover-label > span');
      const shapes = labels.length ? [...svg.querySelectorAll(".ss-shapes > path, .ss-shapes > rect")].filter(shape => getComputedStyle(shape).visibility !== "hidden").map(shape => shape.getBBox()) : [];
      const sx = 624 / Math.max(1, bounds.width);
      const sy = 416 / Math.max(1, bounds.height);
      let count = 0;
      labels.forEach(label => {
        const full = label.getBoundingClientRect();
        // clip-path does not change layout bounds, so measure the visible slice.
        const clip = getComputedStyle(label).clipPath || label.style.clipPath || 'none';
        const values = clip.startsWith('inset(') ? clip.slice(6, -1).trim().split(/\s+/) : [];
        const inset = (v, size) => v?.endsWith('%') ? parseFloat(v) * size / 100 : (parseFloat(v) || 0);
        const rightInset = inset(values[1] ?? values[0], full.width);
        const leftInset = inset(values[3] ?? values[1] ?? values[0], full.width);
        const b = { left: full.left + leftInset, top: full.top, width: Math.max(0, full.width - leftInset - rightInset), height: full.height };
        if (b.width <= 0.5) return;
        const y = (b.top - bounds.top - 2) * sy;
        const bottom = y + (b.height + 4) * sy;
        // Grow the entire opening with the label, including its left extension.
        // This avoids a sudden cut when the first sliver of text appears.
        shapes.forEach(shape => {
          const fullLeft = 8 + (full.left - bounds.left - 4) * sx;
          const fullRight = 8 + (full.right - bounds.left + 4) * sx;
          if (fullRight <= shape.x || fullLeft >= shape.x + shape.width || bottom <= shape.y || y >= shape.y + shape.height) return;
          const fullEnd = Math.min(fullRight, shape.x + shape.width);
          const enterProgress = Math.max(0, Math.min(1, 1 - rightInset / Math.max(1, full.width)));
          const exitProgress = Math.max(0, Math.min(1, leftInset / Math.max(1, full.width)));
          const left = shape.x + (fullEnd - shape.x) * exitProgress;
          const end = shape.x + (fullEnd - shape.x) * enterProgress;
          if (end <= left) return;
          let rect = cuts.children[count++];
          if (!rect) {
            rect = document.createElementNS('http://www.w3.org/2000/svg', 'rect');
            rect.style.fill = 'black';
            cuts.appendChild(rect);
          }
          rect.setAttribute('x', left);
          rect.setAttribute('y', y);
          rect.setAttribute('width', end - left);
          rect.setAttribute('height', bottom - y);
        });
      });
      while (cuts.childElementCount > count) cuts.lastElementChild.remove();
      setHasCuts(count > 0);
      frame = requestAnimationFrame(update);
    };
    frame = requestAnimationFrame(update);
    return () => { cancelAnimationFrame(frame); cuts.replaceChildren(); };
  }, [enabled, idleEnabled]);
  const [visible, setVisible] = useState(false);
  const [bands, setBands] = useState({ title: 72.75, about: 72.75, indexX: 559.25 });
  useLayoutEffect(() => {
    const home = document.querySelector('.home.table-mode');
    if (!home || !enabled) return;
    const title = home.querySelector('.table-site-name');
    const about = home.querySelector('.table-about');
    const index = home.querySelector('.project-index');
    if (!title || !about || !index) return;
    const measure = () => {
      const scale = 624 / Math.max(1, window.innerWidth - 32);
      setBands({ title: title.getBoundingClientRect().width * scale,
        about: about.getBoundingClientRect().width * scale,
        indexX: 8 + (index.getBoundingClientRect().left - 16) * scale });
    };
    const observer = new ResizeObserver(measure);
    [home, title, about, index].forEach(el => observer.observe(el));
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
      if (enabled && idleEnabled && !blocked() && !document.hidden) {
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
  }, [enabled, routeKey, idleEnabled]);
  return createPortal(<div className={`portfolio-screensaver ${enabled && ((idleEnabled && visible) || projectHovered || (!idleEnabled && hasCuts)) ? "is-visible" : ""}`} aria-hidden="true">
    <svg viewBox="8 0 624 416" preserveAspectRatio="none" className="ss-composition" ref={svgRef}>
      <defs>
        <mask id={maskId} maskUnits="userSpaceOnUse" maskContentUnits="userSpaceOnUse" x="8" y="0" width="624" height="416" style={{ maskType: 'luminance' }}>
          <rect x="8" y="0" width="624" height="416" style={{ fill: "white" }} />
          <g ref={cutsRef} style={{ fill: "black" }} />
        </mask>
      </defs>
      <g className="ss-shapes" mask={`url(#${maskId})`}>
      <path d="M8 12 H80.75 V64 H44.375 V125 H8 Z" />
      <path d="M86.75 12 H123.125 V64 H159.5 V99 H86.75 Z" />
      <path d="M123.125 105 H159.5 V164 H86.75 V132 H123.125 Z" />
      <path d="M165.5 145 H201.875 V164 H165.5 Z" />
      <path d="M207.875 12 H244.25 V40 H207.875 Z M244.25 64 H280.625 V106 H244.25 Z" />
      <path d="M286.625 12 H317 V106 H280.625 V139 H250.25 V113 H286.625 Z" />
      <path d="M207.875 113 H244.25 V164 H280.625 V204 H207.875 Z" />
      <path d="M286.625 139 H359.375 V164 H286.625 Z" />
      <path d="M323 12 H359.375 V75 H395.75 V106 H323 Z" />
      <path d="M365.375 22 H480.5 V73 H444.125 V95 H380 V88 H372 V80 H365.375 Z" />
      <path d="M401.75 102 H474.5 V139 H438.125 V180 H401.75 Z" />
      <path d="M365.375 113 H395.75 V180 H323 V171 H365.375 Z" />
      <path d="M486.5 45 H516.875 V95 H553.25 V123 H486.5 Z" />
      <path d="M480.5 130 H553.25 V164 H516.875 V180 H480.5 Z" />
      <path d="M559.25 26 H632 V95 H595.625 V123 H559.25 Z" />
      <path d="M559.25 130 H595.625 V164 H632 V204 H559.25 Z" />
      <rect className="ss-table-band" x="8" y="211" width={bands.title} height="148" />
      <path d="M86.75 171 H159.5 V250 H123.125 V286 H86.75 Z" />
      <path d="M123.125 293 H159.5 V359 H86.75 V322 H123.125 Z" />
      <rect className="ss-table-band" x="165.5" y="211" width={bands.about} height="148" />
      <path d="M286.625 211 H317 V280 H359.375 V322 H286.625 Z" />
      <path d="M365.375 187 H395.75 V250 H323 V211 H365.375 Z" />
      <path d="M365.375 257 H438.125 V322 H401.75 V359 H365.375 Z" />
      <path d="M444.125 187 H474.5 V250 H510.875 V280 H444.125 Z" />
      <path d="M480.5 187 H553.25 V244 H516.875 V211 H480.5 Z" />
      <path d="M480.5 286 H553.25 V322 H516.875 V359 H480.5 Z" />
      <rect className="ss-table-band" x={bands.indexX} y="211" width={Math.max(0, 632 - bands.indexX)} height="148" />
      <path d="M286.625 329 H359.375 V359 H286.625 Z" />
      <path d="M444.125 286 H474.5 V359 H444.125 Z" />
      <path d="M86.75 365 H159.5 V380 H123.125 V394 H86.75 Z" />
      <path d="M165.5 365 H201.875 V380 H238.25 V394 H165.5 Z" />
      <path d="M244.25 365 H280.625 V394 H244.25 Z" />
      <path d="M286.625 365 H359.375 V380 H323 V394 H286.625 Z" />
      <path d="M365.375 380 H401.75 V365 H438.125 V394 H365.375 Z" />
      <path d="M444.125 365 H474.5 V380 H516.875 V394 H444.125 Z" />
      <path d="M522.875 365 H553.25 V394 H522.875 Z" />
      </g>
    </svg>
  </div>, document.body);
}
