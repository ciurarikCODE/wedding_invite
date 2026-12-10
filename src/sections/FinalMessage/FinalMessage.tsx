import { useRef } from 'react';
import { gsap } from '../../animations/gsap';
import { drawLines, focusReveal, revealOnScroll, useScrollMotion } from '../../animations/scrollAnimations';
import { ResponsiveImage } from '../../components/ResponsiveImage/ResponsiveImage';
import { WaxSeal } from '../../components/WaxSeal/WaxSeal';
import { wedding } from '../../config/wedding.config';
import { coupleNames, coupleTitle, weddingDate } from '../../lib/wedding';

/**
 * The closing page: an arched sheet of ivory paper rises over the evening scene.
 * The wax seal returns — the invitation ends where it began — then one sentence,
 * one photograph, and the couple's signature.
 */
export function FinalMessage() {
  const root = useRef<HTMLElement>(null);
  const { images, messages, labels } = wedding;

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
    // The seal is set down gently — a quiet echo of the envelope, not a bounce.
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
              sizes="(min-width: 1024px) 27rem, (min-width: 640px) 24rem, 80vw"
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
      </div>
    </section>
  );
}
