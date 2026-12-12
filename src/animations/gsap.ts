import { useGSAP } from '@gsap/react';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';

gsap.registerPlugin(useGSAP, ScrollTrigger);

gsap.defaults({ ease: 'power3.out', duration: 1 });

// Mobile browsers resize the viewport when the URL bar shows/hides; ignore those
// resizes so scroll-linked effects never jump mid-scroll.
ScrollTrigger.config({ ignoreMobileResize: true });

// The invitation always opens at the top, envelope first: a reload must not return to where
// the guest was (main.tsx asks the browser for that too). It has to go through ScrollTrigger:
// it notes history.scrollRestoration when it is registered — on import, before main.tsx runs —
// and writes that value back on every refresh, which would turn restoring back on.
ScrollTrigger.clearScrollMemory('manual');

export const MOTION_OK = '(prefers-reduced-motion: no-preference)';
export const MOTION_REDUCED = '(prefers-reduced-motion: reduce)';

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' && window.matchMedia(MOTION_REDUCED).matches;

export { gsap, ScrollTrigger, useGSAP };
