import { USE_GRID_INTRO } from "./introGridSettings";
import { useEffect, useLayoutEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useMatch, useNavigate } from "react-router-dom";
import { getProjects, asset } from "./projects";
import { compositionProjects } from "./compositionData";
import { Photographs } from "./TableHomepage";
import PreviewMedia from "./PreviewMedia";
import NavigationOverlay from "./NavigationOverlay";
import AnimatedTitle from "./AnimatedTitle";
import SmoothScroll from "./SmoothScroll";
import "./responsive-portfolio.css";

const projects = getProjects(true);
import { indexColors } from "./indexColors";
const sortedProjects = [...compositionProjects].sort((a, b) => a.name.localeCompare(b.name));
const projectColor = id => indexColors[sortedProjects.length - 1 - sortedProjects.findIndex(p => p.id === id)];
const PROJECT_DURATION = 1.2;
// Identical easing for the height and scroll animations.
const projectEase = t => t * t * (3 - 2 * t);
const ROW_BORDER_CLEARANCE = 1;
const ease = [0.22, 1, 0.36, 1];
let introSeen = false;
const introSettings = { stagger: .15, revealDuration: .6, photographDuration: 3000, photographFade: 650 };
const entranceDuration = ((8 + projects.length) * introSettings.stagger + introSettings.revealDuration) * 1000;

function Reveal({ open, children, id, onExitComplete, projectReveal = false }) {
  const reduced = useReducedMotion();
  const duration = reduced ? 0 : projectReveal ? PROJECT_DURATION : .7;
  return (
    <AnimatePresence initial={false} onExitComplete={onExitComplete}>
      {open && (
        <motion.div key={id || "reveal"} id={id} className={`rp-reveal${projectReveal ? " rp-project-reveal" : ""}`}
          initial={{ height: 0, opacity: projectReveal ? 1 : 0 }}
          animate={{ height: "auto", opacity: 1 }}
          exit={{ height: 0, opacity: projectReveal ? 1 : 0 }}
          transition={{ height: { duration, ease: projectReveal ? projectEase : [0.4, 0, 0.2, 1] }, opacity: { duration: projectReveal ? duration : reduced ? 0 : .3, ease: "easeInOut" } }}>
          <div className="rp-reveal-inner">{children}</div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}

function Gallery({ project, open }) {
  const media = (project.media?.length ? project.media : [1,2,3,4,5].map(n => ({ type: "image", src: project[`show${n}`], caption: project[`caption${n}`] })).filter(m => m.src && !m.src.endsWith("/")));
  const [index, setIndex] = useState(0);
  const track = useRef(null);
  const reduced = useReducedMotion();
  function goTo(i) {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: el.clientWidth * i, behavior: reduced ? "instant" : "smooth" });
  }
  useEffect(() => {
    if (!open) return;
    setIndex(0);
    if (track.current) track.current.scrollLeft = 0;
  }, [open, project.id]);
  if (!media.length) return null;
  return <div className="rp-gallery">
    <div className="rp-gallery-counter" aria-label="Gallery navigation">
      <button type="button" disabled={index === 0} onClick={() => goTo(index-1)} aria-label="Previous media">←</button>
      <span aria-live="polite">{index+1}/{media.length}</span>
      <button type="button" disabled={index === media.length-1} onClick={() => goTo(index+1)} aria-label="Next media">→</button>
    </div>
    <div className="rp-gallery-track" ref={track} data-lenis-prevent-horizontal onScroll={e => {
      const el = e.currentTarget;
      setIndex(Math.max(0, Math.min(media.length - 1, Math.round(el.scrollLeft / (el.clientWidth || 1)))));
    }}>
      {media.map((m,i) => <figure key={`${m.src}-${i}`} className="rp-slide">
        <PreviewMedia media={m} alt={m.alt || `${project.title}, media ${i+1}`} active={open && index === i} />
        {m.caption && <figcaption>{m.caption}</figcaption>}
      </figure>)}
    </div>

  </div>;
}

function ExpandedProject({ project, open }) {
  const paragraphs = [1,2,3,4,5].flatMap(n => (project[`description${n}`] || "").split("\n").filter(Boolean));
  return <div className="rp-expanded">
    <Gallery project={project} open={open} />
    <div className="rp-description">
      {paragraphs.map((p,i) => <p key={i}>{p}</p>)}
      {project.link && <a className="rp-preview" href={project.link} target="_blank" rel="noreferrer">Preview Link</a>}
    </div>
  </div>;
}

export default function ResponsivePortfolio() {
  const routeId = useMatch("/project/:id")?.params.id;
  const navigate = useNavigate();
  const [active, setActive] = useState(() => projects.some(p => p.id === routeId) ? routeId : null);
  const [closing, setClosing] = useState(null);
  const closingRef = useRef(null);
  const closeProgress = useRef(null);
  const [credits, setCredits] = useState(false);
  const [french, setFrench] = useState(false);
  const jumpTimer = useRef(null);
  const closeFrame = useRef(null);
  useEffect(() => () => cancelAnimationFrame(closeFrame.current), []);
  useEffect(() => () => clearTimeout(jumpTimer.current), []);
  const [overlay, setOverlay] = useState(false);
  const reduced = useReducedMotion();
  const [intro, setIntro] = useState(() => !introSeen && !routeId && !reduced);
  const [started, setStarted] = useState(false);
  const [running, setRunning] = useState(false);
  const [fading, setFading] = useState(false);
  const introTimers = useRef([]);
  function cancelIntro() {
    introTimers.current.forEach(clearTimeout);
    introTimers.current = [];
    setFading(false);
    setIntro(false);
  }
  useEffect(() => {
    if (!intro || reduced) return;
    if (USE_GRID_INTRO) {
      const timer = window.setTimeout(() => setIntro(false), entranceDuration);
      return () => clearTimeout(timer);
    }
    introTimers.current = [
      window.setTimeout(() => { setStarted(true); setRunning(true); }, entranceDuration),
      window.setTimeout(() => { setRunning(false); setFading(true); }, entranceDuration + introSettings.photographDuration),
      window.setTimeout(() => { setStarted(false); setFading(false); setIntro(false); }, entranceDuration + introSettings.photographDuration + introSettings.photographFade),
    ];
    return () => introTimers.current.forEach(clearTimeout);
  }, [intro, reduced]);
  const controlsSlot = useRef(null);
  const controls = useRef(null);
  const [fixedControls, setFixedControls] = useState(null);
  useLayoutEffect(() => {
    if (!started || overlay) { setFixedControls(null); return; }
    const slot = controlsSlot.current;
    if (!slot || !controls.current) return;
    const rect = slot.getBoundingClientRect();
    const height = controls.current.getBoundingClientRect().height;
    const top = Math.max(0, Math.min(rect.top, window.innerHeight - height));
    setFixedControls({ top, height });
    const resize = () => setFixedControls(old => old && ({ ...old, top: Math.max(0, Math.min(old.top, window.innerHeight - old.height)) }));
    window.addEventListener("resize", resize);
    return () => window.removeEventListener("resize", resize);
  }, [started, overlay]);
  const scroll = useRef(null);
  const rows = useRef({});
  const header = useRef(null);
  const main = useRef(null);
  const [extraSpace, setExtraSpace] = useState(0);
  useEffect(() => {
    if (!active) return;
    const el = main.current;
    const row = rows.current[active];
    const viewport = el?.closest(".rp-scroll");
    if (!el || !row || !viewport) return;
    const measure = () => {
      const currentExtra = parseFloat(el.style.getPropertyValue("--rp-extra-space")) || 0;
      const target = row.getBoundingClientRect().top - viewport.getBoundingClientRect().top + viewport.scrollTop - Math.ceil(header.current?.getBoundingClientRect().height || 38) - ROW_BORDER_CLEARANCE;
      const naturalHeight = el.getBoundingClientRect().height - currentExtra;
      setExtraSpace(Math.max(0, Math.ceil(target + viewport.clientHeight - naturalHeight)));
    };
    const observer = new ResizeObserver(measure);
    observer.observe(el.querySelector(".rp-projects"));
    observer.observe(viewport);
    measure();
    return () => observer.disconnect();
  }, [active]);
  useEffect(() => { introSeen = true; }, []);
  useEffect(() => {
    if (routeId) {
      setActive(projects.some(p => p.id === routeId) ? routeId : null);
      if (projects.some(p => p.id === routeId)) scrollToProject(routeId);
      navigate("/", { replace: true });
    }
  }, [routeId, navigate]);
  useEffect(() => {
    if (overlay) scroll.current?.lenis?.stop();
    else scroll.current?.lenis?.start();
  }, [overlay]);
  function scrollToProject(id) {
    clearTimeout(jumpTimer.current);

    jumpTimer.current = window.setTimeout(() => {
      const row = rows.current[id];
      const lenis = scroll.current?.lenis;

      if (!row || !lenis) return;

      const viewport = main.current?.closest(".rp-scroll");
      if (!viewport) return;
      const headerHeight = Math.ceil(header.current?.getBoundingClientRect().height || 38);
      const target = Math.max(0, row.getBoundingClientRect().top - viewport.getBoundingClientRect().top + viewport.scrollTop - headerHeight - ROW_BORDER_CLEARANCE);
      lenis.resize();
      lenis.scrollTo(target, {
        immediate: !!reduced,
        duration: 1.0,
      });
    }, reduced ? 0 : PROJECT_DURATION * 1000 + 40);
  }
  function completeClose(id, part) {
    const progress = closeProgress.current;
    if (closingRef.current !== id || progress?.id !== id) return;
    progress[part] = true;
    if (!progress.height || !progress.scroll) return;
    closingRef.current = null;
    closeProgress.current = null;
    setClosing(null);
    setExtraSpace(0);
  }
  function finishClose(id) {
    completeClose(id, "height");
  }
  function closeProject() {
    clearTimeout(jumpTimer.current);
    if (!active) return;
    const id = active;
    const lenis = scroll.current?.lenis;
    const viewport = main.current?.closest(".rp-scroll");
    const start = viewport?.scrollTop || 0;
    const reveal = rows.current[id]?.querySelector(".rp-project-reveal");
    const revealHeight = reveal ? Math.ceil(reveal.getBoundingClientRect().height) : 0;
    closingRef.current = id;
    closeProgress.current = { id, height: false, scroll: !viewport };
    // Cancel pending Lenis motion without locking the scroll container.
    lenis?.scrollTo(start, { immediate: true, force: true });
    // Add the project's height as bottom padding for the whole close, so the page
    // can never become shorter than the scroll position being animated (no clamping).
    // It is reset to 0 in completeClose.
    setExtraSpace(v => v + revealHeight);
    setClosing(id);
    setActive(null);
    if (!viewport) return;
    let startedAt;
    const frame = now => {
      if (startedAt === undefined) startedAt = now;
      const progress = reduced ? 1 : Math.min(1, (now - startedAt) / (PROJECT_DURATION * 1000));
      const position = start * (1 - projectEase(progress));
      if (lenis) lenis.scrollTo(position, { immediate: true, force: true });
      else viewport.scrollTop = position;
      if (progress < 1) {
        closeFrame.current = requestAnimationFrame(frame);
      } else {
        viewport.scrollTop = 0;
        lenis?.resize();
        lenis?.scrollTo(0, { immediate: true, force: true });
        completeClose(id, "scroll");
      }
    };
    closeFrame.current = requestAnimationFrame(frame);
  }
  function toggle(id) {
    if (active === id) {
      closeProject();
      return;
    }
    jump(id);
  }
  function jump(id) {
    if (closingRef.current) return;
    closingRef.current = null;
    setClosing(null);
    cancelIntro();
    setActive(id);
    setRunning(false);
    setStarted(false);
    scrollToProject(id);
  }
  return <>
    <AnimatedTitle />
    <SmoothScroll ref={scroll} className="rp-scroll">
      <main ref={main} style={{ "--rp-extra-space": `${extraSpace}px` }} className={`rp-main${intro ? " rp-content-intro" : ""}${started && !overlay ? " is-animation-started" : ""}${closing ? " is-closing-project" : ""}`}>
        {started && !overlay && (
          <motion.div className="rp-photo-layer" initial={{ opacity: 0 }} animate={{ opacity: fading ? 0 : 1 }} transition={{ duration: reduced ? 0 : .65 }}>
            <Photographs hovered={null} running={running} started={started} clearKey={0} imageWidth={42} />
          </motion.div>
        )}
        <header ref={header} className="rp-header">
          <button type="button" onClick={() => { if (active) closeProject(); else if (!closingRef.current) scroll.current?.lenis?.scrollTo(0); }}>Charlotte Smit</button>
          <nav className="rp-index" aria-label="Project index">
            {[...projects].reverse().map((p,i) => <button key={p.id} type="button" aria-label={p.title} aria-pressed={active === p.id} onClick={() => jump(p.id)} className={active === p.id ? "is-active" : ""} style={{ "--rp-index-color": projectColor(p.id) }}>
              <span className="rp-index-square"><img alt="" src={asset(`images/${compositionProjects.find(c => c.id === p.id)?.indexImage}`)} /></span>
              <span className="rp-index-label"><span>({p.number}) {p.title}</span></span>
            </button>)}
          </nav>
        </header>
        <div className="rp-introduction">
          <section>
            <p>Hi, I’m a web designer and developer with a background in cultural communications working at the intersection of arts and socially-driven projects.</p>
            <p className="rp-indented">This website is iteration 1.1, constantly shapeshifting as my work evolves.</p>
            <button className="rp-indented" type="button" onClick={() => setOverlay(true)}>Some visual experiments.</button>
          </section>
          <section className="rp-contact-section">
            <span className="rp-heading">Let’s talk!</span>
            <div className="rp-contact"><a href="mailto:hello@charlottesmit.com">email</a><a href="https://instagram.com/char__smit" target="_blank" rel="noreferrer">instagram</a><a href="https://github.com/chazrsmit" target="_blank" rel="noreferrer">github</a></div>
          </section>
        </div>
        <section className="rp-projects" aria-label="Projects">
          <div className="rp-table-toolbar">
            <div className="rp-list-heading"><div className="rp-title-line"><span>PROJECT</span></div><div className="rp-meta-line"><span>STATUS</span><span>TYPE</span></div></div>
            <div ref={controlsSlot} className="rp-controls-slot" style={fixedControls ? { minHeight: fixedControls.height } : undefined}>
              <div ref={controls} className={`rp-controls${fixedControls ? " is-fixed" : ""}`} style={fixedControls ? { top: fixedControls.top } : undefined}>
                <button type="button" onClick={() => { cancelIntro(); setStarted(true); setRunning(v => !v); }}>{running ? "Stop animation" : "Start animation"}</button>
                <button type="button" onClick={() => { cancelIntro(); setStarted(false); setRunning(false); }}>Clear animation</button>
              </div>
            </div>
          </div>
          <div className="rp-list">
            {projects.map((p,i) => <article key={p.id} ref={el => { rows.current[p.id] = el; }} className={`rp-project ${active === p.id || closing === p.id ? "is-open" : ""}`} style={{ "--row-index": i }}>
              <button className="rp-project-toggle" type="button" aria-expanded={active === p.id} onClick={() => toggle(p.id)}>
                <span className="rp-title-line"><span className="rp-project-number">({p.number})</span><span className="rp-project-name">{p.title}</span><span className="rp-project-dot" aria-hidden="true" style={{ backgroundColor: projectColor(p.id) }} /></span>
                <span className="rp-meta-line"><span>{p.id === "litteria" ? "Completed" : "Ongoing"}</span><span className="rp-category-labels">{(Array.isArray(p.categories) ? p.categories : (p.categories || "").split(",")).map(c => c.trim()).filter(Boolean).map((c, i) => <span className="rp-category-label" key={i}>{c}</span>)}</span></span>
              </button>
              <Reveal projectReveal open={active === p.id} onExitComplete={() => finishClose(p.id)}>
                {p.technologies && (
                  <span className="rp-technologies-line">
                    {(Array.isArray(p.technologies) ? p.technologies : p.technologies.split(",")).map((tech, i) => <span key={i}>{tech.trim()}</span>)}
                  </span>
                )}
                <ExpandedProject project={p} open={active === p.id} />
              </Reveal>
            </article>)}
          </div>
        </section>
        <footer className="rp-footer" style={{ "--rp-intro-order": 8 + projects.length }}>
          <div className="rp-footer-credits">
            <button type="button" aria-expanded={credits} onClick={() => setCredits(v => !v)}>Credits</button>
            <div className="rp-credit-popover"><Reveal open={credits}><span className="rp-credit-label">Designed and coded by Charlotte Smit © 2026</span></Reveal></div>
          </div>
          <div className="rp-languages">
            <button type="button" aria-current="true" className="rp-language-active" onClick={() => setFrench(false)}>English</button><span> / </span><button type="button" aria-expanded={french} onClick={() => setFrench(v => !v)}>French</button>
            <div className="rp-french-popover"><Reveal open={french}><span className="rp-credit-label">Coming soon!</span></Reveal></div>
          </div>
        </footer>
      </main>
    </SmoothScroll>
    <AnimatePresence>{overlay && <NavigationOverlay section="visual-experiments" onClose={() => setOverlay(false)} />}</AnimatePresence>
  </>;
}