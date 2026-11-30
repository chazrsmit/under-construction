import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { useMatch, useNavigate } from "react-router-dom";
import { getProjects, asset } from "./projects";
import { compositionProjects } from "./compositionData";
import { Photographs } from "./TableHomepage";
import NavigationOverlay from "./NavigationOverlay";
import AnimatedTitle from "./AnimatedTitle";
import SmoothScroll from "./SmoothScroll";
import "./responsive-portfolio.css";

const projects = getProjects(true);
const colors = ["#6A7066", "#683C69", "#C9BA9C", "#ACACD2", "#CACFCB", "#AA90DD", "#B3ABC2"];
const ease = [0.22, 1, 0.36, 1];
let introSeen = false;

function Reveal({ open, children, id }) {
  const reduced = useReducedMotion();
  return <AnimatePresence initial={false}>
    {open && <motion.div id={id} className="rp-reveal" initial={{ height: 0 }} animate={{ height: "auto" }} exit={{ height: 0 }} transition={{ duration: reduced ? 0 : .55, ease }}>
      <div className="rp-reveal-inner">{children}</div>
    </motion.div>}
  </AnimatePresence>;
}

function Gallery({ project }) {
  const media = project.media?.length ? project.media : [1,2,3,4,5].map(n => ({ type: "image", src: project[`show${n}`], caption: project[`caption${n}`] })).filter(m => m.src && !m.src.endsWith("/"));
  const [index, setIndex] = useState(0);
  const track = useRef(null);
  const reduced = useReducedMotion();
  function goTo(i) {
    const el = track.current;
    if (!el) return;
    el.scrollTo({ left: el.clientWidth * i, behavior: reduced ? "instant" : "smooth" });
  }
  if (!media.length) return null;
  return <div className="rp-gallery">
    <div className="rp-gallery-track" ref={track} data-lenis-prevent-horizontal onScroll={e => {
      const el = e.currentTarget;
      setIndex(Math.max(0, Math.min(media.length - 1, Math.round(el.scrollLeft / (el.clientWidth || 1)))));
    }}>
      {media.map((m,i) => <figure key={`${m.src}-${i}`} className="rp-slide">
        {m.type === "video" ? <video src={asset(m.src)} muted loop playsInline controls preload="metadata" /> : <img src={asset(m.src)} alt={m.alt || `${project.title}, image ${i+1}`} loading="lazy" decoding="async" />}
        {m.caption && <figcaption>{m.caption}</figcaption>}
      </figure>)}
    </div>
    <div className="rp-gallery-counter" aria-label="Gallery navigation">
      <button type="button" disabled={index === 0} onClick={() => goTo(index-1)} aria-label="Previous image">prev</button>
      <span aria-live="polite">{index+1}/{media.length}</span>
      <button type="button" disabled={index === media.length-1} onClick={() => goTo(index+1)} aria-label="Next image">next</button>
    </div>
  </div>;
}

function ExpandedProject({ project }) {
  const paragraphs = [1,2,3,4,5].flatMap(n => (project[`description${n}`] || "").split("\n").filter(Boolean));
  return <div className="rp-expanded">
    <Gallery project={project} />
    <div className="rp-description">
      {paragraphs.map((p,i) => <p key={i}>{p}</p>)}
      {project.technologies && <p className="rp-technologies">{Array.isArray(project.technologies) ? project.technologies.join(", ") : project.technologies}</p>}
      {project.link && <a href={project.link} target="_blank" rel="noreferrer">(preview link)</a>}
    </div>
  </div>;
}

export default function ResponsivePortfolio() {
  const routeId = useMatch("/project/:id")?.params.id;
  const navigate = useNavigate();
  const [active, setActive] = useState(() => projects.some(p => p.id === routeId) ? routeId : null);
  const [about, setAbout] = useState(false);
  const [contact, setContact] = useState(false);
  const [overlay, setOverlay] = useState(false);
  const [started, setStarted] = useState(false);
  const [running, setRunning] = useState(false);
  const [intro] = useState(() => !introSeen && !routeId);
  const reduced = useReducedMotion();
  const scroll = useRef(null);
  const rows = useRef({});
  useEffect(() => { introSeen = true; }, []);
  useEffect(() => {
    if (routeId) {
      setActive(projects.some(p => p.id === routeId) ? routeId : null);
      navigate("/", { replace: true });
    }
  }, [routeId, navigate]);
  useEffect(() => {
    if (overlay) scroll.current?.lenis?.stop();
    else scroll.current?.lenis?.start();
  }, [overlay]);
  function toggle(id) {
    setActive(old => old === id ? null : id);
    setAbout(false);
    setContact(false);
    setRunning(false);
    setStarted(false);
  }
  function jump(id) {
    setActive(id); setAbout(false); setContact(false); setRunning(false); setStarted(false);
    // Wait for the accordion and header to settle before measuring the row.
    window.setTimeout(() => {
      const row = rows.current[id];
      if (row) scroll.current?.lenis?.scrollTo(row, { offset: -12, immediate: !!reduced });
    }, reduced ? 0 : 570);
  }
  return <>
    <AnimatedTitle />
    <SmoothScroll ref={scroll} className="rp-scroll">
      <main className={`rp-main ${intro ? "rp-intro" : ""}`}>
        <header className="rp-header">
          <button type="button" onClick={() => { setActive(null); scroll.current?.lenis?.scrollTo(0); }}>Charlotte Smit</button>
          <nav className="rp-index" aria-label="Project index">
            {[...projects].reverse().map((p,i) => <button key={p.id} type="button" aria-label={p.title} aria-pressed={active === p.id} onClick={() => jump(p.id)} style={{ background: colors[i] }}>
              {active !== p.id && <img alt="" src={asset(`images/${compositionProjects.find(c => c.id === p.id)?.indexImage}`)} />}
            </button>)}
          </nav>
        </header>
        <div className="rp-introduction">
          <section>
            {active && <button className="rp-heading" type="button" aria-expanded={about} onClick={() => setAbout(v => !v)}>Hi!</button>}
            <Reveal open={!active || about}>
              <p>{active ? "I’m" : "Hi, I’m"} a web designer and developer with a background in cultural communications working at the intersection of arts and socially-driven projects.</p>
              <p>This website is iteration 1.1, constantly shapeshifting as my work evolves.</p>
              <button type="button" onClick={() => setOverlay(true)}>Some visual experiments.</button>
            </Reveal>
          </section>
          <section>
            <button className="rp-heading" type="button" aria-expanded={!active || contact} onClick={() => active && setContact(v => !v)}>Let’s talk!</button>
            <Reveal open={!active || contact}>
              <div className="rp-contact"><a href="mailto:hello@charlottesmit.com">email</a><a href="https://instagram.com/char__smit" target="_blank" rel="noreferrer">@char__smit</a><a href="https://github.com/chazrsmit" target="_blank" rel="noreferrer">github</a></div>
            </Reveal>
          </section>
        </div>
        <div className="rp-controls">
          <button type="button" onClick={() => { setStarted(true); setRunning(v => !v); }}>{running ? "Stop animation" : "Start animation"}</button>
          <button type="button" onClick={() => { setStarted(false); setRunning(false); }}>Clear animation</button>
        </div>
        <section className="rp-projects" aria-label="Projects">
          <div className="rp-list-heading"><span>[Project]</span><span>[Type]</span><span>[Status]</span></div>
          <div className="rp-list">
            <div className="rp-rectangle" aria-hidden="true" />
            {projects.map((p,i) => <article key={p.id} ref={el => { rows.current[p.id] = el; }} className={`rp-project ${active === p.id ? "is-open" : ""}`} style={{ "--row-index": i }}>
              <button className="rp-project-toggle" type="button" aria-expanded={active === p.id} onClick={() => toggle(p.id)}>
                <span className="rp-project-name">({p.number}) {p.title}</span>
                <span>{p.categories}</span>
                <span>{p.id === "litteria" ? "completed" : "ongoing"}</span>
              </button>
              <Reveal open={active === p.id}><ExpandedProject project={p} /></Reveal>
            </article>)}
          </div>
        </section>
      </main>
    </SmoothScroll>
    {started && <div className="rp-photo-layer"><Photographs hovered={null} running={running} started={started} clearKey={0} /></div>}
    <AnimatePresence>{overlay && <NavigationOverlay section="visual-experiments" onClose={() => setOverlay(false)} />}</AnimatePresence>
  </>;
}
