/**
 * Scroll-linked motion vocabulary. Every effect is:
 *   • transform/opacity only (GPU-composited, cheap on phones),
 *   • tied to natural scrolling (no pinning, no hijacking, no snapping),
 *   • skipped entirely when the visitor prefers reduced motion,
 *   • non-blocking: content is always in the DOM and readable.
 * Call these inside `useScrollMotion` so they are cleaned up automatically.
 */
import type { RefObject } from 'react';
import { gsap, MOTION_OK, ScrollTrigger, useGSAP } from './gsap';

type Target = gsap.DOMTarget;

/**
 * Runs `setup` only when motion is allowed, scoped to `scope` (so selector strings
 * resolve inside the section) and reverted on unmount / preference change.
 */
export function useScrollMotion(scope: RefObject<HTMLElement | null>, setup: () => void, dependencies: unknown[] = []) {
  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add(MOTION_OK, setup);
    },
    { scope, dependencies },
  );
}

/**
 * Gentle fade-up for text and small elements. Elements entering together are
 * staggered so lines appear one after another, like a page being read.
 * (Opacity only — never visibility — so screen readers always see the content.)
 */
export function revealOnScroll(selector: string, { y = 28, stagger = 0.12, start = 'clamp(top 88%)' } = {}) {
  const items = gsap.utils.toArray<HTMLElement>(selector);
  if (!items.length) return;
  gsap.set(items, { opacity: 0, y });
  ScrollTrigger.batch(items, {
    start,
    once: true,
    onEnter: (batch) =>
      gsap.to(batch, { opacity: 1, y: 0, duration: 1.3, ease: 'power3.out', stagger, overwrite: true }),
  });
}

/** Slow vertical drift of an image inside its frame — a camera dolly, not a jolt. */
export function parallax(target: Target, trigger: Target, { from = -6, to = 6 } = {}) {
  gsap.fromTo(
    target,
    { yPercent: from },
    {
      yPercent: to,
      ease: 'none',
      scrollTrigger: { trigger, start: 'top bottom', end: 'bottom top', scrub: 0.6 },
    },
  );
}

/**
 * A framed photograph widens into a full-bleed scene as it reaches the top of the
 * screen — the "camera pulling back" that moves the story from paper to cinema.
 */
export function frameToFullBleed(frame: Target, trigger: Target, { fromScale = 0.86, end = 'top top' } = {}) {
  gsap.fromTo(
    frame,
    { scale: fromScale },
    {
      scale: 1,
      ease: 'none',
      scrollTrigger: { trigger, start: 'top bottom', end, scrub: 0.6 },
    },
  );
}

/** Hairlines draw themselves as they enter. */
export function drawLines(selector: string, { axis = 'y' as 'x' | 'y', start = 'clamp(top 85%)' } = {}) {
  gsap.utils.toArray<HTMLElement>(selector).forEach((line) => {
    gsap.fromTo(
      line,
      { [axis === 'y' ? 'scaleY' : 'scaleX']: 0 },
      {
        [axis === 'y' ? 'scaleY' : 'scaleX']: 1,
        transformOrigin: axis === 'y' ? '50% 0%' : '50% 50%',
        duration: 1.6,
        ease: 'power2.inOut',
        scrollTrigger: { trigger: line, start, once: true },
      },
    );
  });
}

/** Two elements drifting gently towards each other while scrolling ("two hearts, one story"). */
export function converge(left: Target, right: Target, trigger: Target, distance = 5) {
  const scrollTrigger = { trigger, start: 'top bottom', end: 'center center', scrub: 0.8 };
  gsap.fromTo(left, { xPercent: -distance, yPercent: 6 }, { xPercent: 0, yPercent: -2, ease: 'none', scrollTrigger });
  gsap.fromTo(right, { xPercent: distance, yPercent: 14 }, { xPercent: 0, yPercent: 4, ease: 'none', scrollTrigger });
}
