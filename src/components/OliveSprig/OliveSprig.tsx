import { useId } from 'react';

type Point = [number, number];

/** The stem: one gentle cubic curve rising to the right (viewBox 0 0 160 100). */
const STEM: [Point, Point, Point, Point] = [
  [6, 94],
  [52, 84],
  [104, 50],
  [154, 8],
];

function pointAt(t: number): Point {
  const u = 1 - t;
  const [a, b, c, d] = STEM;
  const k = [u * u * u, 3 * u * u * t, 3 * u * t * t, t * t * t];
  return [k[0] * a[0] + k[1] * b[0] + k[2] * c[0] + k[3] * d[0], k[0] * a[1] + k[1] * b[1] + k[2] * c[1] + k[3] * d[1]];
}

function angleAt(t: number): number {
  const u = 1 - t;
  const [a, b, c, d] = STEM;
  const dx = 3 * u * u * (b[0] - a[0]) + 6 * u * t * (c[0] - b[0]) + 3 * t * t * (d[0] - c[0]);
  const dy = 3 * u * u * (b[1] - a[1]) + 6 * u * t * (c[1] - b[1]) + 3 * t * t * (d[1] - c[1]);
  return (Math.atan2(dy, dx) * 180) / Math.PI;
}

interface Leaf {
  x: number;
  y: number;
  angle: number;
  length: number;
  /** Alternate leaves show their paler underside. */
  under: boolean;
}

/** Olive leaves are long and narrow, set alternately along the stem, smaller towards the tip. */
const LEAVES: Leaf[] = [
  ...[0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9].map((t, i) => {
    const [x, y] = pointAt(t);
    const side = i % 2 === 0 ? -1 : 1;
    return { x, y, angle: angleAt(t) + side * 40, length: 40 - i * 1.8, under: side === 1 };
  }),
  { x: STEM[3][0], y: STEM[3][1], angle: angleAt(1), length: 24, under: false },
];

const leafPath = (length: number) => {
  const w = length * 0.19;
  return `M0 0C${length * 0.28} ${-w} ${length * 0.72} ${-w} ${length} 0C${length * 0.72} ${w} ${length * 0.28} ${w} 0 0Z`;
};

const STEM_PATH = `M${STEM[0].join(' ')}C${STEM[1].join(' ')} ${STEM[2].join(' ')} ${STEM[3].join(' ')}`;

interface OliveSprigProps {
  className?: string;
  /**
   * line   — fine botanical line drawing in currentColor (paths can be drawn in
   *          with GSAP through `data-sprig-stroke` and `pathLength=1`).
   * filled — a real sprig in sage tones, e.g. tucked under the ribbon.
   */
  variant?: 'line' | 'filled';
}

/** A small olive sprig, drawn entirely in SVG. Always decorative. */
export function OliveSprig({ className, variant = 'line' }: OliveSprigProps) {
  const uid = useId().replace(/:/g, '');

  if (variant === 'line') {
    return (
      <svg className={className} viewBox="0 0 160 100" overflow="visible" aria-hidden="true" focusable="false">
        <g fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round">
          <path data-sprig-stroke pathLength={1} d={STEM_PATH} />
          {LEAVES.map((leaf, i) => (
            <g key={i} data-sprig-leaf transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.angle})`}>
              <path d={leafPath(leaf.length)} fill="currentColor" fillOpacity="0.07" />
              <path d={`M${leaf.length * 0.12} 0L${leaf.length * 0.84} 0`} strokeOpacity="0.55" strokeWidth="0.9" />
            </g>
          ))}
        </g>
      </svg>
    );
  }

  const top = `sprig-${uid}-top`;
  const under = `sprig-${uid}-under`;
  return (
    <svg className={className} viewBox="0 0 160 100" overflow="visible" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={top} x1="0" y1="-1" x2="0" y2="1" gradientUnits="objectBoundingBox">
          <stop offset="0%" stopColor="#97a383" />
          <stop offset="55%" stopColor="#74815f" />
          <stop offset="100%" stopColor="#56623f" />
        </linearGradient>
        <linearGradient id={under} x1="0" y1="-1" x2="0" y2="1" gradientUnits="objectBoundingBox">
          <stop offset="0%" stopColor="#bcc3a8" />
          <stop offset="100%" stopColor="#8f9a7b" />
        </linearGradient>
      </defs>
      <path d={STEM_PATH} fill="none" stroke="#6b6146" strokeWidth="2" strokeLinecap="round" />
      {LEAVES.map((leaf, i) => (
        <g key={i} transform={`translate(${leaf.x} ${leaf.y}) rotate(${leaf.angle})`}>
          <path d={leafPath(leaf.length)} fill={`url(#${leaf.under ? under : top})`} />
          <path
            d={`M${leaf.length * 0.1} 0L${leaf.length * 0.86} 0`}
            stroke="#f3efe2"
            strokeOpacity={leaf.under ? 0.5 : 0.3}
            strokeWidth="0.8"
            strokeLinecap="round"
          />
        </g>
      ))}
    </svg>
  );
}
