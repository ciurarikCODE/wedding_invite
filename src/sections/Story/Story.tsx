import { useRef } from 'react';
import { drawLines, drawSprig, inkReveal, revealOnScroll, useScrollMotion } from '../../animations/scrollAnimations';
import { OliveSprig } from '../../components/OliveSprig/OliveSprig';
import { wedding } from '../../config/wedding.config';

interface StoryProps {
  id: string;
}

/**
 * "Two hearts, one story" — the editorial page between the first page and the event
 * details. Words only (no photographs): an olive sprig drawn in fine line, the opening
 * line set large in italic, a gold ornament, then the blessing: the parents and the
 * godparents, named — the names stand out, the words around them stay quiet. Last, one
 * italic line, written in as it comes into view, leads straight into the church.
 * Phones: one centred column. Desktop: a two-column spread around a vertical hairline,
 * with the last line centred under it.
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
    inkReveal('[data-ink]', { start: 'clamp(top 86%)', duration: 2.2 });
  });

  return (
    <section
      ref={root}
      id={id}
      aria-labelledby={`${id}-title`}
      className="relative px-6 pt-[clamp(1.5rem,5svh,3rem)] pb-[clamp(3.5rem,9svh,5rem)] lg:px-[8vw] lg:pt-32 lg:pb-24"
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

        {/* The blessing: the parents and the godparents, named */}
        <div className="flex flex-col items-center lg:items-start lg:text-left">
          <p data-reveal className="lede text-[1.15rem] text-ink-soft lg:text-[1.3rem]">
            {blessing.parents}
          </p>
          <FamilyNames names={family.parents} />
          <p data-reveal className="lede mt-9 text-[1.15rem] text-ink-soft lg:mt-10 lg:text-[1.3rem]">
            {blessing.godparents}
          </p>
          <FamilyNames names={family.godparents} />
        </div>
      </div>

      {/* The vow — the church follows */}
      <p
        data-ink="right"
        className="lede mx-auto mt-14 max-w-[22ch] text-center text-[clamp(1.6rem,6.4vw,2.25rem)] text-balance text-ink lg:mt-24"
      >
        {blessing.vow}
      </p>
    </section>
  );
}

/**
 * The names of the parents or the godparents, one couple per line, set like the couple's
 * own names on the first page: upright, with a light gold italic "&".
 */
function FamilyNames({ names }: { names: string[] }) {
  return (
    <p
      data-reveal
      // Sized so the longest line (~14 em) stays on one line, down to the narrowest phones.
      className="mt-2.5 font-serif text-[min(1.9rem,calc((100vw-3rem)/14.2))] leading-[1.32] font-normal text-ink lg:text-[clamp(1.5rem,2.2vw,2rem)]"
    >
      {names.map((name) => {
        const [first, ...rest] = name.split(' & ');
        return (
          <span key={name} className="block">
            {rest.length ? (
              <>
                {first} <span className="font-light text-gold italic">&amp;</span> {rest.join(' & ')}
              </>
            ) : (
              name
            )}
          </span>
        );
      })}
    </p>
  );
}
