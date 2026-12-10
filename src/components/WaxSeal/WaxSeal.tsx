import { useId } from 'react';
import { coupleInitials } from '../../lib/wedding';

interface WaxSealProps {
  className?: string;
  /** Decorative by default; pass a label to expose it to assistive tech. */
  label?: string;
}

/**
 * A pressed wax seal rendered entirely in SVG (no images): an irregular molten edge,
 * a stamped inner disc with a beaded ring, and debossed initials.
 */
export function WaxSeal({ className, label }: WaxSealProps) {
  const uid = useId().replace(/:/g, '');
  const id = (name: string) => `seal-${uid}-${name}`;
  const [first, second] = coupleInitials;

  return (
    <svg
      className={className}
      viewBox="0 0 200 200"
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      focusable="false"
    >
      <defs>
        <radialGradient id={id('wax')} cx="36%" cy="30%" r="80%">
          <stop offset="0%" stopColor="#97a383" />
          <stop offset="42%" stopColor="#6d7a5b" />
          <stop offset="100%" stopColor="#465138" />
        </radialGradient>
        <radialGradient id={id('press')} cx="50%" cy="42%" r="62%">
          <stop offset="0%" stopColor="#6a7757" />
          <stop offset="75%" stopColor="#5a6648" />
          <stop offset="100%" stopColor="#4b563c" />
        </radialGradient>
        <linearGradient id={id('rim')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#ffffff" stopOpacity="0.38" />
          <stop offset="55%" stopColor="#ffffff" stopOpacity="0" />
          <stop offset="100%" stopColor="#000000" stopOpacity="0.32" />
        </linearGradient>
        <linearGradient id={id('rim-in')} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#000000" stopOpacity="0.35" />
          <stop offset="55%" stopColor="#000000" stopOpacity="0" />
          <stop offset="100%" stopColor="#ffffff" stopOpacity="0.3" />
        </linearGradient>
        {/* Molten, slightly irregular wax edge */}
        <filter id={id('edge')} x="-10%" y="-10%" width="120%" height="120%">
          <feTurbulence type="fractalNoise" baseFrequency="0.022" numOctaves="1" seed="8" />
          <feDisplacementMap in="SourceGraphic" scale="13" xChannelSelector="R" yChannelSelector="G" />
        </filter>
        <filter id={id('soft')} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="5" />
        </filter>
      </defs>

      {/* Wax body */}
      <g filter={`url(#${id('edge')})`}>
        <circle cx="100" cy="100" r="88" fill={`url(#${id('wax')})`} />
        <circle cx="100" cy="100" r="88" fill="none" stroke={`url(#${id('rim')})`} strokeWidth="3" />
      </g>

      {/* Stamped disc */}
      <circle cx="100" cy="100" r="63" fill={`url(#${id('press')})`} />
      <circle cx="100" cy="100" r="63" fill="none" stroke={`url(#${id('rim-in')})`} strokeWidth="3.5" />
      <circle
        cx="100"
        cy="100"
        r="53"
        fill="none"
        stroke="#e9e2cf"
        strokeOpacity="0.28"
        strokeWidth="1.6"
        strokeDasharray="0.1 5.2"
        strokeLinecap="round"
      />

      {/* Specular highlight */}
      <ellipse cx="70" cy="56" rx="26" ry="13" fill="#fff" opacity="0.16" filter={`url(#${id('soft')})`} />

      {/* Debossed monogram: shadow, highlight, then face */}
      <g
        fontFamily="'Cormorant Garamond Variable', 'Cormorant Garamond', Georgia, serif"
        fontStyle="italic"
        fontWeight="500"
        textAnchor="middle"
      >
        {[
          { dx: -1.1, dy: -1.1, fill: '#000', opacity: 0.32 },
          { dx: 1, dy: 1.2, fill: '#fff', opacity: 0.22 },
          { dx: 0, dy: 0, fill: '#4a553b', opacity: 1 },
        ].map((layer, i) => (
          <text key={i} x={100 + layer.dx} y={117 + layer.dy} fill={layer.fill} opacity={layer.opacity} fontSize="50">
            {first}
            <tspan fontSize="28" dy="-6" dx="2">
              &amp;
            </tspan>
            <tspan dy="6" dx="2">
              {second}
            </tspan>
          </text>
        ))}
      </g>
    </svg>
  );
}
