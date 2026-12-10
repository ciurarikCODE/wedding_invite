import { type RefObject, useRef } from 'react';
import { gsap, prefersReducedMotion, useGSAP } from '../../animations/gsap';
import { converge, drawLines, revealOnScroll, settle, useScrollMotion } from '../../animations/scrollAnimations';
import { HERO_SIZES } from '../../components/Envelope/Envelope';
import { ResponsiveImage } from '../../components/ResponsiveImage/ResponsiveImage';
import { wedding } from '../../config/wedding.config';
import { coupleNames, weddingDate } from '../../lib/wedding';

interface IntroductionProps {
  /** The photo frame — the envelope's flying photograph lands exactly here. */
  mediaRef: RefObject<HTMLDivElement | null>;
  /** True once the envelope has handed over to the page. */
  revealed: boolean;
}

/**
 * The couple's photograph first, the names beneath it.
 * Phones: the photograph fills the top of the screen and dissolves into the paper
 * where the names begin, so the text never sits on the couple.
 * Desktop: names on the left, the photograph on the right dissolving towards them.
 */
export function Introduction({ mediaRef, revealed }: IntroductionProps) {
  const root = useRef<HTMLElement>(null);
  const { images, messages, labels } = wedding;

  // Hand-over: the photo is already in place; the names arrive one line after another.
  useGSAP(
    () => {
      if (!revealed) return;
      const reduce = prefersReducedMotion();
      gsap.fromTo(
        '[data-intro-item]',
        { opacity: 0, y: reduce ? 0 : 22 },
        {
          opacity: 1,
          y: 0,
          duration: reduce ? 0.5 : 1.5,
          ease: 'power3.out',
          stagger: reduce ? 0 : 0.13,
          delay: reduce ? 0 : 0.25,
        },
      );
    },
    { scope: root, dependencies: [revealed] },
  );

  // While scrolling away, the photograph drifts slower than the page and the names lift off.
  useScrollMotion(
    root,
    () => {
      const scrollTrigger = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.5 };
      gsap.to('[data-intro-photo]', { yPercent: 12, ease: 'none', scrollTrigger });
      gsap.to('[data-intro-copy]', { yPercent: -10, opacity: 0.15, ease: 'none', scrollTrigger });
    },
    [revealed],
  );

  return (
    <section
      ref={root}
      id="introduction"
      aria-labelledby="intro-title"
      className="relative isolate flex min-h-svh flex-col overflow-hidden lg:grid lg:grid-cols-[1fr_54vw]"
    >
      {/* Photograph — takes whatever height the names leave free (never less than half the screen). */}
      <div
        ref={mediaRef}
        className="intro-media relative min-h-[52svh] flex-1 overflow-hidden lg:col-start-2 lg:row-start-1 lg:min-h-svh"
        style={{ opacity: revealed ? 1 : 0 }}
      >
        <div data-intro-photo className="absolute inset-0 will-change-transform">
          <ResponsiveImage image={images.hero} sizes={HERO_SIZES} priority className="h-full w-full object-cover" />
        </div>
      </div>

      {/* Names — on phones they rise into the photograph's dissolve. */}
      <div
        data-intro-copy
        className="relative z-10 -mt-[6svh] flex flex-col items-center px-6 pb-[max(1.5rem,3.5svh)] text-center lg:col-start-1 lg:row-start-1 lg:mt-0 lg:justify-center lg:py-24 lg:pr-10 lg:pl-[8vw] lg:text-left"
      >
        <div className="flex flex-col items-center lg:items-start">
          <p data-intro-item className="eyebrow text-gold-deep" style={{ opacity: 0 }}>
            {messages.heroEyebrow}
          </p>

          <h1
            id="intro-title"
            tabIndex={-1}
            className="display mt-4 text-[clamp(3.25rem,min(17.5vw,12.5svh),9rem)] text-ink outline-none lg:mt-10 lg:text-[clamp(5rem,min(10vw,16svh),9rem)]"
          >
            <span data-intro-item className="block" style={{ opacity: 0 }}>
              {coupleNames[0]}
            </span>
            <span
              data-intro-item
              className="block font-serif text-[0.5em] leading-[1.15] font-light text-gold italic lg:pl-[1.4em]"
              style={{ opacity: 0 }}
            >
              {labels.and}
            </span>
            <span data-intro-item className="block lg:pl-[0.7em]" style={{ opacity: 0 }}>
              {coupleNames[1]}
            </span>
          </h1>

          <p
            data-intro-item
            className="eyebrow mt-6 flex items-center gap-4 text-ink-soft lg:mt-10"
            style={{ opacity: 0 }}
          >
            <span>{weddingDate.weekday}</span>
            <span aria-hidden="true" className="h-px w-8 bg-gold" />
            <time dateTime={weddingDate.iso} className="tabular">
              {weddingDate.numeric}
            </time>
          </p>

          <span
            data-intro-item
            aria-hidden="true"
            className="mt-[clamp(1.25rem,3.5svh,2rem)] flex flex-col items-center gap-2 text-ink-soft lg:mt-16 lg:items-start"
            style={{ opacity: 0 }}
          >
            <span className="eyebrow text-[0.6rem]">{labels.scroll}</span>
            <span className="scroll-cue h-[clamp(1.75rem,4.5svh,2.5rem)] w-px overflow-hidden bg-ink/10">
              <span className="block h-full w-full bg-gold" />
            </span>
          </span>
        </div>
      </div>
    </section>
  );
}

/** "Two hearts, one story" — the two portraits drift towards each other around the line. */
export function Story() {
  const root = useRef<HTMLElement>(null);
  const { images, messages } = wedding;
  const portraits = images.bride && images.groom ? ([images.bride, images.groom] as const) : null;
  const order = wedding.couple.order === 'bride-first' ? [0, 1] : [1, 0];

  useScrollMotion(root, () => {
    revealOnScroll('[data-reveal]');
    drawLines('[data-line]');
    if (portraits) {
      converge('[data-portrait="0"]', '[data-portrait="1"]', root.current);
      settle('[data-portrait-image]', { from: 1.12 });
    }
  });

  return (
    <section ref={root} aria-label={messages.introduction} className="relative px-6 pt-14 pb-24 lg:pt-28 lg:pb-36">
      <div className="mx-auto grid max-w-6xl grid-cols-2 items-start gap-x-4 gap-y-14 sm:gap-x-8 lg:grid-cols-[1fr_1.25fr_1fr] lg:items-center lg:gap-x-16">
        <div className="col-span-2 flex flex-col items-center text-center lg:col-span-1 lg:col-start-2 lg:row-start-1">
          <span data-line aria-hidden="true" className="hairline-v h-16 text-gold lg:h-24" />
          <p data-reveal className="lede my-8 max-w-[16ch] text-[clamp(2rem,7.6vw,3.25rem)] text-balance text-ink">
            {messages.introduction}
          </p>
          <span data-line aria-hidden="true" className="hairline-v h-16 text-gold lg:h-24" />
        </div>

        {portraits &&
          order.map((imageIndex, slot) => {
            const image = portraits[imageIndex];
            const name = imageIndex === 0 ? wedding.couple.bride.firstName : wedding.couple.groom.firstName;
            return (
              <figure
                key={image.src}
                data-portrait={slot}
                className={
                  slot === 0
                    ? 'col-start-1 row-start-2 lg:row-start-1'
                    : 'col-start-2 row-start-2 mt-20 lg:col-start-3 lg:row-start-1 lg:mt-48'
                }
              >
                <div className="aspect-[3/4] overflow-hidden bg-champagne">
                  <div data-portrait-image className="h-full w-full will-change-transform">
                    <ResponsiveImage
                      image={image}
                      sizes="(min-width: 1024px) 22vw, 46vw"
                      className="h-full w-full object-cover"
                    />
                  </div>
                </div>
                <figcaption data-reveal className="lede mt-4 text-center text-[1.2rem] text-ink-soft">
                  {name}
                </figcaption>
              </figure>
            );
          })}
      </div>
    </section>
  );
}
