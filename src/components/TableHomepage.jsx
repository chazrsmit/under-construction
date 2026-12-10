import { useState, useEffect, useRef, useLayoutEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { compositionProjects, compositionSettings as settings } from './compositionData';
import NavigationOverlay from './NavigationOverlay';

const SHOW_HOVER_PHOTOGRAPHS = false;

const introDuration = 5.12;
export function TableNavigation({ isDetail, onHome }) {
    const [overlay, setOverlay] = useState(false);
    const titleRef = useRef(null);
    useLayoutEffect(() => {
        const title = titleRef.current;
        const home = title?.closest(".table-mode");
        if (!home) return;
        const measure = () => home.style.setProperty("--site-name-width", `${title.getBoundingClientRect().width}px`);
        measure();
        const observer = new ResizeObserver(measure);
        observer.observe(title);
        return () => observer.disconnect();
    }, []);
    return <><header className={'table-nav ' + (isDetail ? 'compact' : '')}>
        <button ref={titleRef} className="table-site-name" onClick={onHome}>Charlotte Smit</button>
        {isDetail ? (
            <>
                <div className="table-about table-detail-dropdown" tabIndex={0} data-link-cursor>
                    <span className="table-dropdown-heading"><span className="table-stable-text" data-label="Hi!"><span>Hi!</span></span></span>
                    <div className="table-dropdown-reveal">
                        <div className="table-dropdown-inner">
                            <p><span className="table-line-label">I’m a web designer and developer with a background in cultural communications working at the intersection of arts and coding.</span></p>
                            <p><span className="table-line-label">This website is iteration 1.1, constantly shapeshifting as my work evolves.</span></p>
                        </div>
                    </div>
                </div>
                <div className="table-contact table-detail-dropdown" tabIndex={0} data-link-cursor>
                    <span className="table-dropdown-heading"><span className="table-stable-text" data-label="Let’s talk!"><span>Let’s talk!</span></span></span>
                    <div className="table-dropdown-reveal">
                        <div className="table-dropdown-inner">
                            <a href="mailto:hello@charlottesmit.com"><span className="table-line-label"><span className="table-stable-text" data-label="email"><span>email</span></span></span></a>
                            <a href="https://instagram.com/char__smit" target="_blank" rel="noreferrer"><span className="table-line-label"><span className="table-stable-text" data-label="instagram"><span>instagram</span></span></span></a>
                            <a href="https://github.com/chazrsmit" target="_blank" rel="noreferrer"><span className="table-line-label"><span className="table-stable-text" data-label="github"><span>github</span></span></span></a>
                        </div>
                    </div>
                </div>
            </>
        ) : (
            <>
                <div className="table-about" tabIndex={0} data-link-cursor>Hi, I’m a web designer and developer<span className="table-ellipsis"> (...)</span><div className="table-more"> with a background in cultural communications working at the intersection of arts and coding.<p>This website is iteration 1.1, constantly shapeshifting as my work evolves.</p>{!isDetail && <button className="table-experiments" onClick={() => setOverlay(true)}><span className="table-stable-text" data-label="Some visual experiments."><span>Some visual experiments.</span></span></button>}</div></div>
                <div className="table-contact" tabIndex={0} data-link-cursor><span className="table-contact-heading"><span className="table-stable-text" data-label="Let’s talk!"><span>Let’s talk!</span></span></span><div className="table-more"><a href="mailto:hello@charlottesmit.com"><span className="table-stable-text" data-label="email"><span>email</span></span></a><a href="https://instagram.com/char__smit" target="_blank" rel="noreferrer"><span className="table-stable-text" data-label="instagram"><span>instagram</span></span></a><a href="https://github.com/chazrsmit" target="_blank" rel="noreferrer"><span className="table-stable-text" data-label="github"><span>github</span></span></a></div></div>
            </>
        )}
    </header><AnimatePresence>{overlay && <NavigationOverlay section="visual-experiments" onClose={() => setOverlay(false)} />}</AnimatePresence></>;
}
export function ProjectIntroduction({ title }) { return <motion.div aria-hidden="true" className="table-project-intro" initial={{ opacity: 0 }} animate={{ opacity: [0, 1, 1, 0] }} transition={{ duration: 2.8, times: [0, .25, .55, 1] }}>{title}</motion.div> }
export function Photographs({ hovered, running, started, clearKey, imageWidth = settings.imageWidth, tripleHover = false }) {
    const canvas = useRef(null); const state = useRef({ hovered, running, started }); state.current = { hovered, running, started };
    useEffect(() => {
        const c = canvas.current, ctx = c.getContext('2d'); let frame, last = 0, items = new Map(), w, h; const images = new Map();
        const sources = compositionProjects.flatMap(p => [
            { key: p.id, id: p.id, filename: p.image, hoverOnly: false },
            ...(tripleHover ? (p.hoverImages || []).slice(0, 1).map((filename, i) => ({ key: `${p.id}-hover-${i}`, id: p.id, filename, hoverOnly: true })) : [])
        ]);
        for (const source of sources) { const img = new Image(); img.src = `${import.meta.env.BASE_URL}images/${source.filename}`; images.set(source.key, img); }
        function resize() { w = c.clientWidth; h = c.clientHeight; c.width = w; c.height = h; items.clear() }; resize(); window.addEventListener('resize', resize);
        function draw(t) {
            const dt = Math.min((t - last) / 1000, .05); last = t; ctx.clearRect(0, 0, w, h); const { hovered, running, started } = state.current; const iw = w * imageWidth / 100, ih = iw / settings.imageAspectRatio; const mx = Math.max(0, w - iw), my = Math.max(0, h - ih);
            for (const p of sources) { const isHovered = hovered === p.id; const hasTriple = tripleHover && compositionProjects.find(project => project.id === p.id)?.hoverImages?.length; const wanted = p.hoverOnly
  ? isHovered && !started
  : started || (isHovered && !hasTriple); const moving = p.hoverOnly ? isHovered : started ? (running && !isHovered) : isHovered; let a = items.get(p.key); if (wanted && !a) { a = { x: Math.random() * mx, y: Math.random() * my, d: Math.random() * Math.PI * 2, target: 0, elapsed: 0, alpha: 0, stamps: [] }; a.target = a.d; items.set(p.key, a) } if (!a) continue; if (!wanted) { items.delete(p.key); continue } a.alpha = Math.max(0, Math.min(1, a.alpha + dt * (wanted ? 5 : -2.5))); if (!wanted && a.alpha === 0) { items.delete(p.key); continue } if (moving) { a.elapsed += dt * 1000; if (a.elapsed >= settings.directionChangeInterval) { a.target += (Math.random() - .5) * Math.PI * 1.5; a.elapsed = 0 } a.d += Math.atan2(Math.sin(a.target - a.d), Math.cos(a.target - a.d)) * (1 - Math.exp(-settings.directionSmoothness * dt)); a.x += Math.cos(a.d) * settings.movementSpeed * dt; a.y += Math.sin(a.d) * settings.movementSpeed * dt; if (a.x < 0 || a.x > mx) { a.d = Math.PI - a.d; a.target = a.d } if (a.y < 0 || a.y > my) { a.d = -a.d; a.target = a.d } a.x = Math.max(0, Math.min(mx, a.x)); a.y = Math.max(0, Math.min(my, a.y)); const prev = a.stamps.at(-1); if (!prev || Math.hypot(a.x - prev.x, a.y - prev.y) >= settings.trailSpacing) a.stamps.push({ x: a.x, y: a.y }); if (a.stamps.length > 500) a.stamps.shift() } }
            const order = [...items.entries()].sort(([id], [other]) => Number(sources.find(s => s.key === id)?.id === hovered) - Number(sources.find(s => s.key === other)?.id === hovered)); for (const [id, a] of order) { const img = images.get(id); if (!img.complete || !img.naturalWidth) continue; ctx.globalAlpha = a.alpha; for (const pos of [...a.stamps, a]) ctx.drawImage(img, pos.x, pos.y, iw, ih) } ctx.globalAlpha = 1; frame = requestAnimationFrame(draw)
        } frame = requestAnimationFrame(draw); return () => { cancelAnimationFrame(frame); window.removeEventListener('resize', resize) };
    }, [clearKey, imageWidth, tripleHover]); return <canvas className="table-photos" ref={canvas} aria-hidden="true" />;
}
// Measure the actual top text widths, including after fonts load.
function TableRectangles({ onIntroEnd }) {
    const ref = useRef(null);

    useLayoutEffect(() => {
        const home = ref.current.closest('.table-mode');
        const title = home.querySelector('.table-site-name');
        const index = home.querySelector('.project-index');
        if (!title) return;

        function measure() {
            ref.current?.style.setProperty('--left-band-width', `${title.getBoundingClientRect().width}px`);
            const indexWidth = index?.getBoundingClientRect().width;
            if (indexWidth > 0) ref.current?.style.setProperty('--right-band-width', `${indexWidth}px`);
        }

        measure();
        const observer = new ResizeObserver(measure);
        [home, title, index].filter(Boolean).forEach(el => observer.observe(el));
        return () => observer.disconnect();
    }, []);

    return (
        <div className="table-rectangles" ref={ref} aria-hidden="true">
            <div className="table-rectangle table-rectangle-left" />
            <div className="table-rectangle table-rectangle-middle" />
            <div className="table-rectangle table-rectangle-right" onAnimationEnd={onIntroEnd} />
        </div>
    );
}
const capitalizeWords = (value = '') => value.replace(/(^|[\s,])([a-z])/g, (_, space, letter) => space + letter.toUpperCase());
export default function TableHomepage({ projects, hovered, setHovered, onClick, intro, onIntroEnd }) {
    const [playingIntro, setPlayingIntro] = useState(intro); const [running, setRunning] = useState(false); const [started, setStarted] = useState(false); const [clearKey, setClearKey] = useState(0);
    useEffect(() => { if (!playingIntro) return; const timer = setTimeout(() => { setPlayingIntro(false); onIntroEnd() }, introDuration * 1000); return () => clearTimeout(timer) }, [playingIntro]);
    return <div className={'table-home ' + (playingIntro ? 'table-intro-playing' : '') + (started ? ' table-animation-started' : '')}>
        <footer className="table-footer">
            <div className="table-credits" tabIndex={0} data-link-cursor>
                <div className="table-dropdown-reveal"><div className="table-dropdown-inner">
                    <span className="table-line-label">Designed and coded by Charlotte Smit © 2026</span>
                </div></div>
                <span className="table-dropdown-heading"><span className="table-stable-text" data-label="Credits"><span>Credits</span></span></span>
            </div>
            <div className="table-languages">
                <span className="table-language-active" aria-current="true">English</span>
                <span> / </span>

                <span
                    className="table-language-french"
                    tabIndex={0}
                    data-link-cursor
                >
                    <span className="table-stable-text" data-label="French"><span>French</span></span>
                    <span className="table-language-tooltip">
                        Coming soon!
                    </span>
                </span>
            </div>
        </footer>
        <TableRectangles onIntroEnd={() => { if (playingIntro) { setPlayingIntro(false); onIntroEnd(); } }} />

        <div className="table-projects" role="table" aria-label="Projects">
            <div className="table-heading table-grid" role="row">
                <span>PROJECT</span>
                <span>TYPE</span>
                <span>STATUS</span>
            </div>
            {projects.map((p, i) => {
                const active = hovered === p.id;
                const status = p.id === 'litteria' ? 'Completed' : 'Ongoing';
                const technologies = Array.isArray(p.technologies)
                    ? p.technologies.join(', ') : (p.technologies || '');
                return (
                    <button
                        key={p.id}
                        style={{ '--row-index': i }}
                        className={'table-project-row table-grid ' + (active ? 'active' : '')}
                        data-link-cursor
                        onMouseEnter={() => setHovered(p.id)}
                        onMouseLeave={() => setHovered(null)}
                        onFocus={() => setHovered(p.id)}
                        onBlur={() => setHovered(null)}
                        onClick={() => onClick(p)}
                    >
                        <span className="table-cell table-name">
                            <span className="table-base-name">{p.title}</span>
                            <span className="table-number">
                                <span>{p.number}</span>
                                <span className="table-reveal"><span>{p.title}</span></span>
                            </span>
                        </span>
                        <span className="table-cell">
                            <span className="table-base">{capitalizeWords(p.categories || '')}</span>
                            <span className="table-cover"><span>{capitalizeWords(p.categories)}</span></span>
                        </span>
                        <span className="table-cell">
                            <span className="table-base">{status}</span>
                            <span className="table-cover"><span>{status}</span></span>
                        </span>
                    </button>
                );
            })}
        </div>
            
                <Photographs
                    tripleHover
                    hovered={SHOW_HOVER_PHOTOGRAPHS ? hovered : null}
                    running={running}
                    started={started}
                    clearKey={clearKey}
                />
            


        <div className="table-controls">
            <button
                onClick={() => {
                    setStarted(true);
                    setRunning(v => !v);
                }}
            >
                {running ? 'Stop animation' : 'Start animation'}
            </button>

            <button
                onClick={() => {
                    setRunning(false);
                    setStarted(false);
                    setHovered(null);
                    setClearKey(v => v + 1);
                }}
            >
                Clear animation
            </button>
        </div>
    </div>

}
