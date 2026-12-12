import { useRef } from 'react';
import { drawLines, drawSprig, revealOnScroll, useScrollMotion } from '../../animations/scrollAnimations';
import { OliveSprig } from '../../components/OliveSprig/OliveSprig';
import { wedding } from '../../config/wedding.config';
import { coupleTitle } from '../../lib/wedding';

interface StoryProps {
  id: string;
}

/**
 * "Two hearts, one story" — the editorial page between the first page and the event
 * details. Words only (no photographs): an olive sprig drawn in fine line, the opening
 * line set large in italic, a gold ornament, then the blessing — with the parents and the
 * godparents, named, the couple will make their vows before God (the church follows) —
 * and the couple's signature.
 * Phones: one centred column. Desktop: a two-column spread around a vertical hairline.
 */
export function Story({ id }: StoryProps) {
  const root = useRef<HTMLElement>(null);
  const { messages, family } = wedding;
  const { blessing } = messages;

  useScrollMotion(root, () => {
    drawLines('[data-line]');
    drawLines('[data-line-x]', { axis: 'x' });
    drawSprig('[data-sprig]');
    revealOnScroll('[data-reveal]');
  });

  return (
    <section
      ref={root}
      id={id}
      aria-labelledby={`${id}-title`}
      className="relative px-6 pt-[clamp(1.5rem,5svh,3rem)] pb-2 lg:px-[8vw] lg:pt-32 lg:pb-12"
    >
      <div className="mx-auto flex max-w-6xl flex-col items-center text-center lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-center lg:gap-x-[clamp(3rem,6vw,6rem)]">
        {/* The opening line */}
        <div className="flex flex-col items-center lg:items-end lg:text-right">
          <span data-line aria-hidden="true" className="hairline-v h-14 text-gold lg:hidden" />
          <span data-sprig aria-hidden="true" className="mt-7 block w-[7.5rem] text-sage-deep lg:mt-0 lg:w-36">
            <OliveSprig className="h-auto w-full" />
          </span>
          <h2
            id={`${id}-title`}
            data-reveal
            className="lede mt-6 max-w-[17ch] text-[clamp(2rem,7.8vw,3.4rem)] text-balance text-ink lg:mt-8"
          >
            {messages.introduction}
          </h2>
        </div>

        {/* Ornament: horizontal on phones, a vertical hairline on desktop */}
        <div aria-hidden="true" className="my-10 flex items-center gap-4 text-gold lg:my-0 lg:h-full lg:flex-col">
          <span data-line-x className="hairline-h w-14 lg:hidden" />
          <span data-line className="hidden hairline-v min-h-24 flex-1 lg:block" />
          <span className="block size-[5px] rotate-45 bg-gold/70" />
          <span data-line className="hidden hairline-v min-h-24 flex-1 lg:block" />
          <span data-line-x className="hairline-h w-14 lg:hidden" />
        </div>

        {/* The blessing — parents and godparents, named — and the couple's signature */}
        <div className="flex max-w-[31ch] flex-col items-center font-serif text-[1.3rem] leading-[1.6] text-pretty text-ink-soft lg:items-start lg:text-left lg:text-[1.45rem]">
          <p data-reveal>{blessing.parents}</p>
          <FamilyNames names={family.parents} />
          <p data-reveal className="mt-5">
            {blessing.godparents}
          </p>
          <FamilyNames names={family.godparents} />
          <p data-reveal className="mt-5">
            {blessing.vow}
          </p>
          <p data-reveal className="eyebrow mt-8 text-gold-deep">
            {coupleTitle}
          </p>
        </div>
      </div>
    </section>
  );
}

/** The names of the parents or the godparents, one family per line, in the italic voice. */
function FamilyNames({ names }: { names: string[] }) {
  return (
    <p data-reveal className="lede mt-2 text-[1.5rem] leading-[1.4] text-balance text-ink lg:text-[1.7rem]">
      {names.map((name) => (
        <span key={name} className="block">
          {name}
        </span>
      ))}
    </p>
  );
}
