import { useId } from 'react';

/**
 * Champagne satin ribbon pieces, drawn in SVG. Each one is rendered inside its own
 * HTML element (see RibbonInvitation), so the knot, both loops and both tails can be
 * moved independently while the bow comes undone.
 *
 * Satin reads as satin through its light: a bright streak along each piece, a
 * darker turn where it folds, and a shadowed inside where a loop opens.
 */

type Side = 'left' | 'right';

const MIRROR = (width: number) => `translate(${width} 0) scale(-1 1)`;

function useIds(...names: string[]) {
  const uid = useId().replace(/:/g, '');
  return Object.fromEntries(names.map((n) => [n, `ribbon-${uid}-${n}`])) as Record<string, string>;
}

/**
 * One bow loop; drawn pointing left, mirrored for the right-hand loop. It attaches to the
 * knot at its inner end (≈ 96.7% / 51% of the box). Built like a real folded ribbon:
 * the darker back of the satin seen through the opening, a broad front band arching over
 * the top and turning at the far end, and a narrow band returning underneath.
 */
export function RibbonLoop({ side }: { side: Side }) {
  const id = useIds('front', 'back', 'under', 'gather');
  return (
    <svg viewBox="0 0 120 78" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id.front} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#f8efda" />
          <stop offset="38%" stopColor="#ecdab6" />
          <stop offset="100%" stopColor="#cfb58a" />
        </linearGradient>
        {/* The back of the satin, in the shadow of the front band. */}
        <linearGradient id={id.back} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#9c7f53" />
          <stop offset="55%" stopColor="#bda177" />
          <stop offset="100%" stopColor="#d6bf96" />
        </linearGradient>
        <linearGradient id={id.under} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#e3cfa8" />
          <stop offset="100%" stopColor="#b59a6d" />
        </linearGradient>
        {/* The loop is gathered into the knot: darker towards its inner end. */}
        <linearGradient id={id.gather} x1="0" y1="0" x2="1" y2="0">
          <stop offset="70%" stopColor="#6e5432" stopOpacity="0" />
          <stop offset="100%" stopColor="#6e5432" stopOpacity="0.38" />
        </linearGradient>
      </defs>
      <g transform={side === 'right' ? MIRROR(120) : undefined}>
        {/* Silhouette = the back of the ribbon, seen through the opening */}
        <path
          d="M116 31C98 17 66 3 34 5C13 6.5 3 20 5 36C7 52 26 62 56 58C80 55 101 50 116 47Z"
          fill={`url(#${id.back})`}
        />
        {/* Narrow band returning underneath */}
        <path
          d="M12 47C22 57 38 60.5 56 58C80 55 101 50 116 47L116 42.5C98 45.5 78 48.5 56 49.5C38 50.3 23 49.5 12 47Z"
          fill={`url(#${id.under})`}
        />
        {/* Broad front band arching over the top and turning at the far end */}
        <path
          d="M116 31C98 17 66 3 34 5C13 6.5 3 20 5 36C6 41 8.5 44.5 12 47C11.5 37 17 26 34 22.5C60 17.5 92 27 116 38.5Z"
          fill={`url(#${id.front})`}
        />
        <path
          d="M116 31C98 17 66 3 34 5C13 6.5 3 20 5 36C7 52 26 62 56 58C80 55 101 50 116 47Z"
          fill={`url(#${id.gather})`}
        />
        <g fill="none" strokeLinecap="round">
          {/* light running along the satin */}
          <path d="M108 26C88 14.5 62 6.5 35 8.2" stroke="#fffaf0" strokeOpacity="0.75" strokeWidth="2" />
          <path d="M22 13C14 18 10.5 26 11 34" stroke="#fffaf0" strokeOpacity="0.4" strokeWidth="1.6" />
          {/* the turn at the far end, and the lip of the opening */}
          <path d="M12 47C8.5 43.5 6.5 39.5 6.5 34" stroke="#7d6340" strokeOpacity="0.28" strokeWidth="1.1" />
          <path d="M14 45C14.5 35 20 27 34.5 23.8C60 19 91 28.5 114 39.5" stroke="#7d6340" strokeOpacity="0.3" strokeWidth="0.9" />
        </g>
      </g>
    </svg>
  );
}

/** The knot at the centre of the bow: a short wrap of ribbon, gathered into soft folds. */
export function RibbonKnot() {
  const id = useIds('face');
  return (
    <svg viewBox="0 0 44 46" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id.face} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#b39668" />
          <stop offset="26%" stopColor="#e6d3ae" />
          <stop offset="44%" stopColor="#f8eedb" />
          <stop offset="66%" stopColor="#dfc9a1" />
          <stop offset="100%" stopColor="#a98c60" />
        </linearGradient>
      </defs>
      <path d="M6 6C15 2.5 29 2.5 38 6C41.5 16 41.5 30 38 40C29 43.5 15 43.5 6 40C2.5 30 2.5 16 6 6Z" fill={`url(#${id.face})`} />
      <g fill="none" strokeLinecap="round">
        <path d="M12 7C13.6 17 13.6 29 12 39" stroke="#7d6340" strokeOpacity="0.3" strokeWidth="1.1" />
        <path d="M27 6.5C28 16.5 28 29.5 27 39.5" stroke="#7d6340" strokeOpacity="0.2" strokeWidth="0.9" />
        <path d="M33 7C31.6 17 31.6 29 33 39" stroke="#7d6340" strokeOpacity="0.3" strokeWidth="1.1" />
        <path d="M19.5 6C21 16 21 30 19.5 40" stroke="#fffaf0" strokeOpacity="0.6" strokeWidth="2.6" />
        {/* top and bottom edges where the wrap turns behind */}
        <path d="M7.5 6.8C15.5 4 28.5 4 36.5 6.8" stroke="#fffaf0" strokeOpacity="0.35" strokeWidth="1" />
        <path d="M7.5 39.4C15.5 42.2 28.5 42.2 36.5 39.4" stroke="#6e5432" strokeOpacity="0.3" strokeWidth="1" />
      </g>
    </svg>
  );
}

/** A hanging tail with a swallowtail cut; drawn for the left side, mirrored for the right. */
export function RibbonTail({ side }: { side: Side }) {
  const id = useIds('face', 'twist');
  return (
    <svg viewBox="0 0 30 120" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={id.face} x1="0" y1="0" x2="1" y2="0">
          <stop offset="0%" stopColor="#b79b6e" />
          <stop offset="28%" stopColor="#e8d6b2" />
          <stop offset="46%" stopColor="#f7ecd6" />
          <stop offset="70%" stopColor="#dbc49b" />
          <stop offset="100%" stopColor="#ad9167" />
        </linearGradient>
        {/* Where the tail twists out from under the knot. */}
        <linearGradient id={id.twist} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor="#6e5432" stopOpacity="0.42" />
          <stop offset="14%" stopColor="#6e5432" stopOpacity="0" />
        </linearGradient>
      </defs>
      <g transform={side === 'right' ? MIRROR(30) : undefined}>
        <path d="M5 0L25 0C26 32 27.5 72 27 114L16.5 103L6 116C5 78 4.5 38 5 0Z" fill={`url(#${id.face})`} />
        <path d="M5 0L25 0C26 32 27.5 72 27 114L16.5 103L6 116C5 78 4.5 38 5 0Z" fill={`url(#${id.twist})`} />
        <g fill="none" strokeLinecap="round" strokeLinejoin="round">
          <path d="M13.5 8C14 40 15 72 15 97" stroke="#fffaf0" strokeOpacity="0.5" strokeWidth="2" />
          <path d="M27 114L16.5 103L6 116" stroke="#8a6f48" strokeOpacity="0.32" strokeWidth="1" />
        </g>
      </g>
    </svg>
  );
}
