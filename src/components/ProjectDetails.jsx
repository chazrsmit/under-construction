import { useEffect, useRef, useState, useLayoutEffect } from "react";
import { motion, AnimatePresence, useReducedMotion } from "framer-motion";
import { Navigate, useOutletContext, useParams } from "react-router-dom";
import { asset } from "./projects";
import lqip from "./lqip.json";
import "./project-details.css";

const container = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12, delayChildren: 0.7 } },
};

const item = {
  hidden: { opacity: 0, filter: "blur(12px)" },
  show: {
    opacity: 1,
    filter: "blur(0px)",
    transition: { duration: 0.9, ease: "easeOut" },
  },
};

const gradientColumn = {
  hidden: {},
  show: { transition: { staggerChildren: 0.12 } },
};

const splitParagraphs = (text) =>
  (text || "")
    .split("\n")
    .map((paragraph) => paragraph.trim())
    .filter(Boolean);

function BlurImage({ src, alt, priority }) {
  const placeholder = lqip[src];
  const imgRef = useRef(null);
  const [loaded, setLoaded] = useState(false);
  const [ratio, setRatio] = useState(
    placeholder ? `${placeholder.w} / ${placeholder.h}` : "3 / 2"
  );

  // covers images that are already cached before React attaches onLoad
  useEffect(() => {
    const img = imgRef.current;
    if (img && img.complete && img.naturalWidth > 0) {
      setRatio(`${img.naturalWidth} / ${img.naturalHeight}`);
      setLoaded(true);
    }
  }, []);

  return (
    <div
      className={`blur-image ${loaded ? "is-loaded" : ""}`}
      style={{ aspectRatio: ratio }}
    >
      {placeholder && (
        <img
          className="blur-image__placeholder"
          src={placeholder.src}
          alt=""
          aria-hidden="true"
        />
      )}
      <img
        ref={imgRef}
        className="blur-image__full"
        src={asset(src)}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        onError={(event) =>
          console.warn(`Image not found: ${event.currentTarget.src}`)
        }
        onLoad={(event) => {
          const { naturalWidth, naturalHeight } = event.currentTarget;
          setRatio(`${naturalWidth} / ${naturalHeight}`);
          setLoaded(true);
        }}
      />
    </div>
  );
}

function DesktopMedia({ project }) {
  const media = [...(project.media || [])].sort((a, b) => Number(b.type === "video") - Number(a.type === "video"));
  const [index, setIndex] = useState(0);
  const reduced = useReducedMotion();
  const total = media.length;
  if (!total) return null;
  const element = media[index % total];
  const move = (direction) => setIndex(i => (i + direction + total) % total);
  const format = n => String(n).padStart(2, "0");
  return (
    <div className="detail-carousel">
      <div className="detail-carousel-controls">
        <span aria-live="polite">{format(index + 1)}/{format(total)}</span>
        <div>
          <button type="button" aria-label="Previous media" disabled={total < 2} onClick={() => move(-1)}>←</button>
          <button type="button" aria-label="Next media" disabled={total < 2} onClick={() => move(1)}>→</button>
        </div>
      </div>
      <div className="detail-carousel-stage">
        <AnimatePresence mode="wait" initial={false}>
          <motion.figure key={index} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reduced ? 0 : .25 }}>
            {element.type === "video" ? <video src={asset(element.src)} autoPlay muted loop playsInline /> : <img src={asset(element.src)} alt={element.alt || project.title} />}
            {element.caption && <figcaption>{element.caption}</figcaption>}
          </motion.figure>
        </AnimatePresence>
      </div>
    </div>
  );
}

function DesktopDescription({ sections, link }) {
  const ref = useRef(null);
  const [twoColumns, setTwoColumns] = useState(false);
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const measure = () => {
      el.style.columnCount = "1";
      const overflow = el.scrollHeight > el.clientHeight + 1;
      el.style.removeProperty("column-count");
      setTwoColumns(overflow);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(el);
    document.fonts?.ready.then(() => { if (ref.current === el) measure(); });
    return () => observer.disconnect();
  }, [sections, link]);
  return <div ref={ref} className={`detail-editorial-description ${twoColumns ? "is-two-columns" : ""}`}>
    {sections.flatMap(section => section.paragraphs.map((paragraph, i) => <p key={`${section.n}-${i}`}>{paragraph}</p>))}
    {link && <a className="detail-editorial-preview" href={link} target="_blank" rel="noreferrer">preview link</a>}
  </div>;
}

function ProjectMetadata({ project }) {
  const categories = (project.categories || "")
    .split(",")
    .map((category) => category.trim())
    .filter(Boolean);

  const technologies = (
    Array.isArray(project.technologies)
      ? project.technologies
      : (project.technologies || "").split(",")
  )
    .map((technology) => technology.trim())
    .filter(Boolean);

  return (
    <div className="detail-project-metadata">

      <div className="detail-categories">
        {project.id !== "litteria" && <span className="detail-status-label">ongoing</span>}
        {categories.map((category) => (
          <span
            className="detail-category-label"
            key={category}
          >
            {category}
          </span>
        ))}
      </div>

      {technologies.length > 0 && (
        <div className="detail-technologies">
          {/* <span className="detail-technologies-heading">
            technologies used
          </span> */}

          <div className="detail-technologies-list">
            {technologies.map((technology) => (
              <span
                className="detail-technology-label"
                key={technology}
              >
                {technology}
              </span>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

function ProjectNavigation({
  project,
  projects,
  transitionTo,
}) {
  const sortedProjects = [...projects].sort(
    (a, b) => a.title.localeCompare(b.title)
  );

  const currentIndex = sortedProjects.findIndex(
    (p) => p.id === project.id
  );

  const total = sortedProjects.length;

  if (total < 2 || currentIndex === -1) return null;

  const previousProject =
    sortedProjects[(currentIndex - 1 + total) % total];

  const nextProject =
    sortedProjects[(currentIndex + 1) % total];

  const formatNumber = (number) =>
    String(number).padStart(2, "0");

  return (
    <nav
      className="detail-project-navigation"
      aria-label="Project navigation"
    >
      <button
        type="button"
        aria-label={`Previous project: ${previousProject.title}`}
        onClick={() =>
          transitionTo(`/project/${previousProject.id}`, "previous")
        }
      >
        ← {previousProject.title}
      </button>

      <span className="detail-navigation-index">
        {formatNumber(currentIndex + 1)}/{formatNumber(total)}
      </span>

      <button
        type="button"
        aria-label={`Next project: ${nextProject.title}`}
        onClick={() =>
          transitionTo(`/project/${nextProject.id}`, "next")
        }
      >
        {nextProject.title} →
      </button>
    </nav>
  );
}
export default function ProjectDetails() {
  const { id } = useParams();
  const {
  isMobile,
  projects,
  transitionTo,
} = useOutletContext();

  const project = projects.find((p) => p.id === id);



  if (!project) {
    return <Navigate to="/" replace />;
  }

  const sections = [1, 2, 3, 4, 5]
    .map((n) => ({
      n,
      paragraphs: splitParagraphs(project[`description${n}`]),
      image: project[`show${n}`],
      caption: project[`caption${n}`],
    }))
    .filter((section) => section.paragraphs.length > 0 || section.image);

  const taglines = [project.tagline1, project.tagline2, project.tagline3].filter(Boolean);

  const renderFigure = (section, priority) => (
    <motion.figure className="detail-figure" variants={item} key={section.n}>
      <BlurImage
        src={section.image}
        alt={`${project.title}, screenshot ${section.n}`}
        priority={priority}
      />
      {section.caption && (
        <figcaption className="detail-caption">({section.caption})</figcaption>
      )}
    </motion.figure>
  );

  const header = (
    <>
      <motion.h1
  className="detail-title"
  variants={item}
>

    <span>{project.title}</span>

</motion.h1>

      {!isMobile && project.summary && (
        <motion.p className="detail-summary" variants={item}>
          ({project.number}) {project.summary}
        </motion.p>
      )}

      {isMobile ? (
  <motion.div
    className="detail-meta"
    variants={item}
  >
    <p>({project.technologies})</p>
  </motion.div>
) : (
  <ProjectMetadata project={project} />
)}

      {/* {taglines.length > 0 && (
        <motion.ul className="detail-taglines" variants={item}>
          {taglines.map((tagline) => (
            <li key={tagline}>{tagline}</li>
          ))}
        </motion.ul>
      )} */}

      {project.link && (
  <motion.a
    className="detail-preview-link"
    href={project.link}
    target="_blank"
    rel="noreferrer"
    variants={item}
  >
    (preview link)
  </motion.a>
)}
    </>
  );

  /* MOBILE: one scrolling page, each image followed by its text */
  if (isMobile) {
    return (
      <motion.div
        className="detail-page"
        variants={container}
        initial="hidden"
        animate="show"
      >
        {header}

        <div className="detail-body">
          {sections.map((section, index) => (
            <section
              className={`detail-section ${index === 0 ? "detail-section--first" : ""}`}
              key={section.n}
            >
              {section.image && renderFigure(section, index === 0)}

              {section.paragraphs.length > 0 && (
                <motion.div className="detail-text" variants={item}>
                  {section.paragraphs.map((paragraph, i) => (
                    <p key={i}>{paragraph}</p>
                  ))}
                </motion.div>
              )}
            </section>
          ))}
        </div>
      </motion.div>
    );
  }

  const textSections = sections.filter(section => section.paragraphs.length > 0);
  const technologies = (Array.isArray(project.technologies) ? project.technologies : (project.technologies || "").split(",")).map(t => t.trim()).filter(Boolean);
  const categories = (project.categories || "").split(",").map(c => c.trim()).filter(Boolean);
  return (
    <div className="detail-desktop detail-editorial" key={project.id}>
      <div className="detail-editorial-copy">
        <h1 className="detail-editorial-title"><span>({project.number})</span><span>{project.title}</span></h1>
        <div className="detail-editorial-categories">
          <span>{project.id === "litteria" ? "Completed" : "Ongoing"}</span>
          {categories.map(c => <span key={c}>{c}</span>)}
        </div>
        <DesktopDescription sections={textSections} link={project.link} />
      </div>
      <div className="detail-editorial-technologies">
        {Array.from({ length: Math.ceil(technologies.length / 3) }, (_, i) => (
          <div className="detail-tech-column" key={i}>
            {technologies.slice(i * 3, i * 3 + 3).map((t, j) => <span key={j}>{t}</span>)}
          </div>
        ))}
      </div>
      <DesktopMedia project={project} key={project.id} />
      <ProjectNavigation project={project} projects={projects} transitionTo={transitionTo} />
      <button className="detail-editorial-close" type="button" onClick={() => transitionTo("/")}>close</button>
    </div>
  );
}
