import { useRef } from 'react';
import { gsap } from '../../animations/gsap';
import { drawLines, focusReveal, revealOnScroll, useScrollMotion } from '../../animations/scrollAnimations';
import { CalendarButton } from '../../components/CalendarButton/CalendarButton';
import { ResponsiveImage } from '../../components/ResponsiveImage/ResponsiveImage';
import { WaxSeal } from '../../components/WaxSeal/WaxSeal';
import { wedding } from '../../config/wedding.config';
import { coupleNames, coupleTitle, rsvpDate, weddingDate } from '../../lib/wedding';

/**
 * The closing page: an arched sheet of ivory paper rises over the evening scene.
 * The couple's olive wax seal, one sentence, the closing photograph (the only couple
 * photo after the first page), the couple's signature, the date to reply by and, last,
 * the button that adds the wedding to the guest's calendar.
 */
export function FinalMessage() {
  const root = useRef<HTMLElement>(null);
  const { images, messages, labels } = wedding;
  const [rsvpBefore, rsvpAfter = ''] = messages.rsvp.split('{date}');
  const closingZoom = images.closing.zoom ?? 1;

  useScrollMotion(root, () => {
    revealOnScroll('[data-reveal]');
    focusReveal('[data-focus]');
    drawLines('[data-line]');
    gsap.fromTo(
      '[data-final-photo]',
      { scale: 1.12 },
      {
        scale: 1,
        ease: 'none',
        scrollTrigger: { trigger: '[data-final-frame]', start: 'top bottom', end: 'bottom 60%', scrub: 0.8 },
      },
    );
    // The seal is set down gently, not with a bounce.
    gsap.from('[data-final-seal]', {
      opacity: 0,
      scale: 0.86,
      rotation: -6,
      duration: 1.6,
      ease: 'power3.out',
      scrollTrigger: { trigger: '[data-final-seal]', start: 'clamp(top 90%)', once: true },
    });
  });

  return (
    <section
      ref={root}
      id="closing"
      aria-labelledby="closing-title"
      className="paper relative z-10 -mt-[14svh] rounded-t-[50%_14svh] px-6 pt-[max(6rem,14svh)] pb-[max(3.5rem,env(safe-area-inset-bottom))] text-center lg:-mt-[18svh] lg:rounded-t-[50%_18svh]"
    >
      <div className="mx-auto flex max-w-3xl flex-col items-center">
        <div data-final-seal className="w-[4.5rem]">
          <WaxSeal label={coupleTitle} />
        </div>

        <p data-reveal className="lede mt-10 max-w-[19ch] text-[clamp(1.85rem,6.8vw,3rem)] text-balance text-ink">
          {messages.closing}
        </p>

        <div
          data-final-frame
          className="arch relative mt-14 aspect-[3/4.2] w-[min(80vw,24rem)] overflow-hidden bg-champagne lg:mt-16 lg:w-[27rem]"
        >
          <div data-final-photo className="h-full w-full will-change-transform">
            <ResponsiveImage
              image={images.closing}
              // Framed closer (zoom) = drawn larger than the arch: ask for a sharper file to match.
              sizes={`(min-width: 1024px) calc(27rem * ${closingZoom}), (min-width: 640px) calc(24rem * ${closingZoom}), calc(80vw * ${closingZoom})`}
              className="h-full w-full object-cover"
            />
          </div>
        </div>

        <p data-reveal className="lede mt-14 text-[1.45rem] text-ink-soft">
          {messages.signOff}
        </p>
        <h2 id="closing-title" data-focus className="display mt-2 text-[clamp(3rem,13.5vw,6.5rem)] text-balance text-ink">
          {coupleNames[0]} <span className="text-[0.62em] text-gold italic">{labels.and}</span> {coupleNames[1]}
        </h2>

        <span data-line aria-hidden="true" className="hairline-v mt-10 h-14 text-gold" />
        <p data-reveal className="eyebrow tabular mt-6 text-gold-deep">
          <time dateTime={weddingDate.iso}>{weddingDate.numeric}</time>
        </p>

        {/* The last line, as on a printed invitation: when to reply by. */}
        <p data-reveal className="lede mt-12 max-w-[26ch] text-[1.6rem] text-balance text-ink-soft lg:text-[1.85rem]">
          {rsvpBefore}
          <time dateTime={rsvpDate.iso} className="whitespace-nowrap text-ink">
            {rsvpDate.medium}
          </time>
          {rsvpAfter}
        </p>

        {/* The guest takes the day with them: date, time, places and map links in their own calendar. */}
        {/* data-track-end: reaching it counts as "scrolled to the end" (lib/analytics.ts). */}
        <div data-reveal data-track-end className="mt-10">
          <CalendarButton />
        </div>
      </div>
    </section>
  );
}
