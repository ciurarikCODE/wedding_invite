import { useRef } from 'react';
import { gsap } from '../../animations/gsap';
import { drawLines, useScrollMotion } from '../../animations/scrollAnimations';

interface SectionTransitionProps {
  /** A single line, like a film intertitle: "First, we say yes". */
  text: string;
  /** Light = ivory paper, dark = the deep warm tone between the cinematic scenes. */
  tone?: 'light' | 'dark';
}

/**
 * A quiet chapter card between scenes: a hairline draws down, one italic line
 * appears, and a hairline leads the eye into what comes next.
 */
export function SectionTransition({ text, tone = 'light' }: SectionTransitionProps) {
  const root = useRef<HTMLDivElement>(null);

  useScrollMotion(root, () => {
    drawLines('[data-line]', { start: 'clamp(top 92%)' });
    gsap.from('[data-interlude]', {
      opacity: 0,
      y: 18,
      duration: 1.8,
      ease: 'power2.out',
      scrollTrigger: { trigger: root.current, start: 'clamp(top 72%)', once: true },
    });
  });

  const surface = tone === 'dark' ? 'paper-night text-ivory' : 'paper text-ink';
  const line = tone === 'dark' ? 'text-gold/80' : 'text-gold';

  return (
    <div ref={root} className={`${surface} relative flex flex-col items-center px-6 py-14 text-center lg:py-20`}>
      <span data-line aria-hidden="true" className={`hairline-v h-16 lg:h-24 ${line}`} />
      <p data-interlude className="lede my-7 text-[clamp(1.9rem,7.4vw,3.25rem)]">
        {text}
      </p>
      <span data-line aria-hidden="true" className={`hairline-v h-16 lg:h-24 ${line}`} />
    </div>
  );
}
