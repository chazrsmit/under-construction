import { useLayoutEffect, useState, useRef } from 'react';
import { createPortal } from 'react-dom';
import { AnimatePresence, motion, useReducedMotion } from 'framer-motion';
import './project-hover-labels.css';

// 1 = regular grid; 2 = staggered grid.
const LABEL_COMPOSITION = 1;

const LABEL_DELAY = 0.06;
const LABEL_STAGGER = 0.035;
const LABEL_DURATION = 0.4;

// Third row: only columns 2, 5, 6 and 7.
// JavaScript indices start at zero.
const TABLE_ROW_COLUMNS = [1, 4, 5, 6];

// Coordinates are percentages of viewport width and height.
// Each entry: [x, y, content type].
const compositions = {
  1: Array.from({ length: 4 }, (_, i) => 10 + i * 80 / 3)
    .flatMap((y, rowIndex) =>
      Array.from({ length: 8 }, (_, column) => column)
        .filter(column =>
          rowIndex !== 2 || TABLE_ROW_COLUMNS.includes(column)
        )
        .map(column => [
          `calc(var(--grid-gutter) + ${column} * var(--grid-step))`,
          y,
          'name'
        ])
    ),

  2: [
    [17, 7.2, 'name'],
    [45.1, 7.2, 'category'],
    [73.2, 7.2, 'name'],

    [2.35, 23.9, 'name'],
    [30.5, 23.9, 'name'],
    [58.6, 23.9, 'category'],
    [86.7, 23.9, 'name'],

    [-6.5, 44.6, 'name'],
    [21.65, 44.6, 'category'],
    [49.8, 44.6, 'name'],
    [77.9, 44.6, 'name'],

    [4.45, 67.9, 'name'],
    [32.6, 67.9, 'category'],
    [60.7, 67.9, 'name'],
    [88.8, 67.9, 'name'],

    [20.8, 90.1, 'category'],
    [48.9, 90.1, 'name'],
    [77, 90.1, 'name'],
  ],
};

// Increasing x and decreasing y produces
// a bottom-left to top-right wave.
const columnScores = {
  "var(--column-1)": 0,
  "var(--column-2)": 25,
  "var(--hover-column-6)": 37.5,
  "var(--column-3)": 50,
  "var(--column-4)": 75,
  "var(--column-5)": 87.5
};

const diagonalScore = ([x, y]) =>
  (
    typeof x === "number"
      ? x
      : columnScores[x] ??
        Number(x.match(/\+ (\d+) \*/)?.[1] || 0) * 12.5
  ) - y;

function HoverComposition({ project }) {
  const reducedMotion = useReducedMotion();

  /* Previously used category labels;
     retained for future layouts.

  const categories = (Array.isArray(project.categories)
    ? project.categories.join(', ')
    : project.categories || '').toLowerCase();
  */

  const name = project
    ? `${project.number || ''} ${project.title || project.name || ''}`.trim()
    : '';

  const probe = useRef(null);

  const [layout, setLayout] = useState({
    name: '',
    positions: []
  });

  useLayoutEffect(() => {
    if (!project || !probe.current) return;

    const home = document.querySelector(
      '.home.table-mode:not(.project-detail-open)'
    );

    if (!home) return;

    const root = probe.current.parentElement;

    const candidates = [...compositions[LABEL_COMPOSITION]]
      .sort((a, b) => diagonalScore(a) - diagonalScore(b));

    const selector = `
      .table-about,
      .table-contact,
      .table-site-name,
      .project-index,
      .table-heading > span,
      .table-base-name,
      .table-base,
      .table-number > span:first-child,
      .table-controls,
      .table-credits,
      .table-languages
    `;

    let cancelled = false;

    const measure = () => {
      if (cancelled || !probe.current) return;

      const obstacles = [...home.querySelectorAll(selector)]
        .flatMap(el => {
          const style = getComputedStyle(el);

          if (
            style.display === 'none' ||
            style.visibility === 'hidden'
          ) {
            return [];
          }

          // Measure actual text rather than
          // the entire table cell or row.
          if (
            el.matches(
              '.table-heading > span, .table-base-name, .table-base, .table-number > span:first-child'
            )
          ) {
            const range = document.createRange();

            range.selectNodeContents(el);

            return [...range.getClientRects()];
          }

          return [el.getBoundingClientRect()];
        })
        .filter(r => r.width && r.height);

      const bounds = root.getBoundingClientRect();
      const accepted = [];

      const positions = candidates.filter(([x, y]) => {
        probe.current.style.left =
          typeof x === 'number' ? `${x}%` : x;

        probe.current.style.top = `${y}%`;

        const r = probe.current.getBoundingClientRect();

        const gap = 6;

        const overlaps = b =>
          r.left < b.right + gap &&
          r.right > b.left - gap &&
          r.top < b.bottom + gap &&
          r.bottom > b.top - gap;

        if (
          r.left < bounds.left ||
          r.right > bounds.right ||
          r.top < bounds.top ||
          r.bottom > bounds.bottom ||
          [...obstacles, ...accepted].some(overlaps)
        ) {
          return false;
        }

        accepted.push(r);

        return true;
      });

      setLayout(previous =>
        previous.name === name &&
        JSON.stringify(previous.positions) ===
          JSON.stringify(positions)
          ? previous
          : { name, positions }
      );
    };

    measure();

    const observer = new ResizeObserver(measure);

    observer.observe(home);

    home.querySelectorAll(selector).forEach(el =>
      observer.observe(el)
    );

    window.addEventListener('resize', measure);

    document.fonts?.ready.then(measure);

    return () => {
      cancelled = true;
      observer.disconnect();
      window.removeEventListener('resize', measure);
    };

  }, [project?.id, name]);

  if (!project || typeof document === 'undefined') {
    return null;
  }

  return (
    <div
      key={project.id}
      className="project-hover-labels"
      aria-hidden="true"
    >
      <div
        ref={probe}
        className="project-hover-label-probe"
        style={{
          position: 'absolute',
          visibility: 'hidden',
          whiteSpace: 'nowrap',
          width: 'max-content',
          padding: '4px 0',
          transform: 'translateY(-50%)'
        }}
      >
        {name}
      </div>

      {(layout.name === name ? layout.positions : [])
        .map(([x, y, type], index) => (
          <div
            key={`${x}-${y}`}
            className="project-hover-label"
            style={{
              left: typeof x === "number" ? `${x}%` : x,
              top: `${y}%`
            }}
          >
            <motion.span
              initial={{
                clipPath: reducedMotion
                  ? 'inset(0% 0% 0% 0%)'
                  : 'inset(0% 100% 0% 0%)'
              }}
              animate={{
                clipPath: 'inset(0% 0% 0% 0%)'
              }}
              exit={{
                clipPath: 'inset(0% 0% 0% 100%)',
                transition: {
                  duration: reducedMotion ? 0 : LABEL_DURATION,
                  delay: 0,
                  ease: 'easeInOut'
                }
              }}
              transition={{
                duration: reducedMotion ? 0 : LABEL_DURATION,
                delay: reducedMotion
                  ? 0
                  : LABEL_DELAY + index * LABEL_STAGGER,
                ease: 'easeInOut'
              }}
            >
              <span>{name}</span>
            </motion.span>
          </div>
        ))}
    </div>
  );
}

export default function ProjectHoverLabels({ project }) {
  if (typeof document === 'undefined') return null;

  return createPortal(
    <AnimatePresence mode="sync">
      {project && (
        <HoverComposition
          key={project.id}
          project={project}
        />
      )}
    </AnimatePresence>,
    document.body
  );
}