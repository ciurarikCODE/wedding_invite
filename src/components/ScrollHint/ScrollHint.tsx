import { type MouseEvent, type TransitionEvent, useEffect, useState } from 'react';
import { prefersReducedMotion } from '../../animations/gsap';

interface ScrollHintProps {
  /** id of the section below. */
  targetId: string;
  /** Screen-reader name; nothing is written on screen. */
  label: string;
  /**
   * Written beside a fingertip's outline that presses and glides up, shown in the line's
   * place until the guest first scrolls; then it dissolves for good and the line remains.
   */
  coach?: string;
  className?: string;
}

/**
 * A quiet "keep going" cue: a fine vertical line with a bead of light sliding down it
 * and a small chevron. It is a real link to the next section (so it also works with
 * the keyboard), but it never intercepts scrolling.
 */
export function ScrollHint({ targetId, label, coach, className = '' }: ScrollHintProps) {
  const [coachState, setCoachState] = useState<'on' | 'leaving' | 'off'>('on');
  const coaching = Boolean(coach) && coachState !== 'off';

  useEffect(() => {
    if (!coach || coachState !== 'on') return;
    const onScroll = () => {
      if (window.scrollY > 4) setCoachState('leaving');
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [coach, coachState]);

  const onCoachFaded = (e: TransitionEvent<HTMLSpanElement>) => {
    if (e.target === e.currentTarget && coachState === 'leaving') setCoachState('off');
  };

  const onClick = (e: MouseEvent<HTMLAnchorElement>) => {
    const target = document.getElementById(targetId);
    if (!target) return;
    e.preventDefault();
    target.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
  };

  return (
    <a
      href={`#${targetId}`}
      onClick={onClick}
      data-scroll-hint
      className={`scroll-hint ${coaching && coachState === 'on' ? 'is-coaching' : ''} ${className}`}
    >
      <span className="sr-only">{label}</span>
      <span aria-hidden="true" className="scroll-hint-line">
        <span className="scroll-hint-track">
          <span className="scroll-hint-bead" />
        </span>
        <svg focusable="false" className="scroll-hint-arrow" viewBox="0 0 14 8">
          <path d="M1 1.2 7 6.8l6-5.6" fill="none" stroke="currentColor" strokeWidth="1.1" strokeLinecap="round" />
        </svg>
      </span>
      {coaching && (
        <span
          aria-hidden="true"
          className={`swipe-coach ${coachState === 'leaving' ? 'is-leaving' : ''}`}
          onTransitionEnd={onCoachFaded}
        >
          <span className="swipe-coach-body">
            <span className="swipe-coach-lane">
              <span className="swipe-coach-trace" />
              <span className="swipe-coach-ripple" />
              <svg focusable="false" className="swipe-coach-touch" viewBox="0 0 20 24">
                <ellipse cx="10" cy="12" rx="9.25" ry="11.25" pathLength={1} />
              </svg>
            </span>
            <span className="swipe-coach-text">{coach}</span>
          </span>
        </span>
      )}
    </a>
  );
}
