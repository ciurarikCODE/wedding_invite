import { useRef } from 'react';
import { drawLines, inkReveal, useScrollMotion } from '../../animations/scrollAnimations';

interface SectionTransitionProps {
  /** A single line, like a film intertitle: "First, we say yes". */
  text: string;
  /** Light = the ivory paper of the page, dark = the deep warm tone between the cinematic scenes. */
  tone?: 'light' | 'dark';
}

/**
 * A quiet chapter card between scenes: a hairline draws down, one italic line is
 * written in from left to right, and a hairline leads the eye into what comes next.
 */
export function SectionTransition({ text, tone = 'light' }: SectionTransitionProps) {
  const root = useRef<HTMLDivElement>(null);

  useScrollMotion(root, () => {
    drawLines('[data-line]', { start: 'clamp(top 92%)' });
    inkReveal('[data-ink]', { start: 'clamp(top 78%)', duration: 2.4 });
  });

  // Light cards are transparent: they sit on the page's continuous sheet of paper.
  // Dark cards tuck 1px under the scene above, so a sub-pixel gap can never let a
  // hairline of light paper show between two dark scenes.
  const surface = tone === 'dark' ? 'paper-night -mt-px text-ivory' : 'text-ink';
  const line = tone === 'dark' ? 'text-gold/80' : 'text-gold';

  return (
    <div ref={root} className={`${surface} relative flex flex-col items-center px-6 py-14 text-center lg:py-20`}>
      <span data-line aria-hidden="true" className={`hairline-v h-16 lg:h-24 ${line}`} />
      <p data-ink="right" className="lede my-7 text-[clamp(1.9rem,7.4vw,3.25rem)] text-balance">
        {text}
      </p>
      <span data-line aria-hidden="true" className={`hairline-v h-16 lg:h-24 ${line}`} />
    </div>
  );
}
