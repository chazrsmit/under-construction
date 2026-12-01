import { createPortal } from 'react-dom';
import { motion, useReducedMotion } from 'framer-motion';
import './project-hover-labels.css';

// 1 = regular grid; 2 = staggered grid.
const LABEL_COMPOSITION = 1;
const LABEL_DELAY = 0.06;
const LABEL_STAGGER = 0.035;
const LABEL_DURATION = 0.4;

// Coordinates are percentages of viewport width and height.
// Each entry: [x, y, content type].
const compositions = {
  // Previous three-row layout: [7.6, 46.3, 91.5]
  // SVG rectangle grid: y = 64, 164, 257, 380 in a 416-unit viewBox.
  1: [64, 164, 257, 380].map(y => y / 416 * 100).flatMap(y =>
    [1, 2, 3, 4, 5].map(column => [`var(--column-${column})`, y, 'name'])
  ),
  2: [
    [17, 7.2, 'name'], [45.1, 7.2, 'category'], [73.2, 7.2, 'name'],
    [2.35, 23.9, 'name'], [30.5, 23.9, 'name'], [58.6, 23.9, 'category'], [86.7, 23.9, 'name'],
    [-6.5, 44.6, 'name'], [21.65, 44.6, 'category'], [49.8, 44.6, 'name'], [77.9, 44.6, 'name'],
    [4.45, 67.9, 'name'], [32.6, 67.9, 'category'], [60.7, 67.9, 'name'], [88.8, 67.9, 'name'],
    [20.8, 90.1, 'category'], [48.9, 90.1, 'name'], [77, 90.1, 'name'],
  ],
};

// Increasing x and decreasing y produces a bottom-left to top-right wave.
const diagonalScore = ([x, y]) => (typeof x === "number" ? x : (Number(x.match(/\d+/)[0]) - 1) * 25) - y;

export default function ProjectHoverLabels({ project }) {
  const reducedMotion = useReducedMotion();
  if (!project || typeof document === 'undefined') return null;
  /* Previously used category labels; retained for future layouts.
  const categories = (Array.isArray(project.categories)
    ? project.categories.join(', ')
    : project.categories || '').toLowerCase();
  */
const name = `${project.number || ''} ${project.title || project.name || ''}`.trim();

  return createPortal(
    <div key={project.id} className="project-hover-labels" aria-hidden="true">
      {[...compositions[LABEL_COMPOSITION]].sort((a, b) => diagonalScore(a) - diagonalScore(b)).map(([x, y, type], index) => (
        <motion.div
          key={index}
          className="project-hover-label"
          style={{ left: typeof x === "number" ? `${x}%` : x, top: `${y}%` }}
          initial={{ gridTemplateColumns: reducedMotion ? '1fr' : '0fr' }}
          animate={{ gridTemplateColumns: '1fr' }}
          transition={{ duration: reducedMotion ? 0 : LABEL_DURATION,
            delay: reducedMotion ? 0 : LABEL_DELAY + index * LABEL_STAGGER,
            ease: 'easeInOut' }}
        >
          <span><span>{name}</span></span>
        </motion.div>
      ))}
    </div>, document.body
  );
}
