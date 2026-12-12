/**
 * Scroll-linked motion vocabulary. Each kind of content has its own voice, so the
 * page never repeats one effect everywhere:
 *   body text      revealOnScroll   gentle fade-up, lines one after another
 *   display type   focusReveal      sharpens into focus in place
 *   italic lines   inkReveal        written in from left to right
 *   detail blocks  printReveal      set line by line, top to bottom, like fresh print
 *   ornaments      drawLines / drawSprig   hairlines and botanical lines draw themselves
 *   photographs    parallax / frameToFullBleed (scrubbed with scrolling)
 *
 * Every effect is:
 *   • transform/opacity (plus a short-lived mask or blur on small text) — cheap on phones,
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

/**
 * A botanical line drawing draws itself: the stem first, then the leaves open along it.
 * Expects the markup of `<OliveSprig variant="line">` (pathLength=1 strokes).
 */
export function drawSprig(selector: string, { start = 'clamp(top 88%)' } = {}) {
  gsap.utils.toArray<HTMLElement>(selector).forEach((el) => {
    gsap
      .timeline({ scrollTrigger: { trigger: el, start, once: true } })
      .fromTo(
        el.querySelectorAll('[data-sprig-stroke]'),
        { strokeDasharray: 1, strokeDashoffset: 1 },
        { strokeDashoffset: 0, duration: 1.6, ease: 'power2.inOut' },
      )
      .fromTo(
        el.querySelectorAll('[data-sprig-leaf]'),
        { opacity: 0, scale: 0.35, transformOrigin: '0% 50%' },
        { opacity: 1, scale: 1, duration: 1, ease: 'power2.out', stagger: 0.11 },
        0.3,
      );
  });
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

/**
 * Ink: the element is uncovered by a soft-edged mask that sweeps down (a block of
 * details being "printed") or across (an italic line being written). The mask
 * lives in CSS (`[data-ink]`) and only exists while `--ink` is set, so the element
 * is never masked or clipped at rest.
 */
export function inkReveal(selector: string, { start = 'clamp(top 85%)', duration = 2.2, y = 0 } = {}) {
  gsap.utils.toArray<HTMLElement>(selector).forEach((el) => {
    gsap.fromTo(
      el,
      { '--ink': 0, y },
      {
        '--ink': 130,
        y: 0,
        duration,
        ease: 'power1.inOut',
        scrollTrigger: { trigger: el, start, once: true },
        onComplete: () => gsap.set(el, { clearProps: '--ink' }),
      },
    );
  });
}

/**
 * Print: a detail block is printed from top to bottom. A line of "ink" runs down the
 * block at an even pace (`sweep` seconds), and each line of the block (its children)
 * darkens in and settles into place as the ink reaches it.
 *
 * Only opacity and transform change, and each line gets a layer of its own just for the
 * reveal, so the phone only re-composes it. Not a moving mask (inkReveal): over the venue
 * photographs that repaints the whole block, large type and its soft shadow included, on
 * every frame, and scrolling stutters while it plays. (Without `will-change` a line moving
 * by fractions of a pixel is also re-rasterised on every frame.)
 */
export function printReveal(selector: string, { start = 'clamp(top 88%)', y = 18, sweep = 1.4, duration = 1 } = {}) {
  gsap.utils.toArray<HTMLElement>(selector).forEach((block) => {
    const lines = gsap.utils.toArray<HTMLElement>(block.children);
    if (!lines.length) return;
    gsap.set(lines, { opacity: 0, y });
    ScrollTrigger.create({
      trigger: block,
      start,
      once: true,
      onEnter: () => {
        // Measured now, with the webfonts in: how far down the block each line begins.
        const box = block.getBoundingClientRect();
        const depth = (line: HTMLElement) => (line.getBoundingClientRect().top - box.top) / (box.height || 1);
        gsap.set(lines, { willChange: 'transform, opacity' });
        gsap.to(lines, {
          opacity: 1,
          y: 0,
          duration,
          ease: 'power1.out',
          stagger: (_index: number, line: HTMLElement) => sweep * gsap.utils.clamp(0, 1, depth(line)),
          // Back to plain text at rest: no layers kept alive, no leftover transforms.
          onComplete: () => gsap.set(lines, { clearProps: 'willChange,transform,opacity' }),
        });
      },
    });
  });
}

/**
 * Focus pull for large display type: the words arrive softly out of focus and
 * sharpen in place — no travel, so big type never jumps.
 */
export function focusReveal(selector: string, { start = 'clamp(top 86%)' } = {}) {
  gsap.utils.toArray<HTMLElement>(selector).forEach((el) => {
    gsap.fromTo(
      el,
      { opacity: 0, filter: 'blur(10px)' },
      {
        opacity: 1,
        filter: 'blur(0px)',
        duration: 1.8,
        ease: 'power2.out',
        clearProps: 'filter',
        scrollTrigger: { trigger: el, start, once: true },
      },
    );
  });
}
