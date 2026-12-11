import type { MouseEvent } from 'react';
import { prefersReducedMotion } from '../../animations/gsap';

interface ScrollHintProps {
  /** id of the section below. */
  targetId: string;
  /** Screen-reader name; nothing is written on screen. */
  label: string;
  className?: string;
}

/**
 * A quiet "keep going" cue: a fine vertical line with a bead of light sliding down it
 * and a small chevron. It is a real link to the next section (so it also works with
 * the keyboard), but it never intercepts scrolling.
 */
export function ScrollHint({ targetId, label, className = '' }: ScrollHintProps) {
  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById(targetId);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <a href={`#${targetId}`} onClick={onClick} data-scroll-hint className={`scroll-hint ${className}`}>
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className="scroll-hint-track">
        <span className="scroll-hint-bead" />
      </span>
      <svg aria-hidden="true" focusable="false" className="scroll-hint-arrow" viewBox="0 0 14 8">
        <path d="M1 1.2 7 6.8l6-5.6" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
      </svg>
    </a>
  );
}
