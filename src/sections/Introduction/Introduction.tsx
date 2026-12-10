import { type RefObject, useRef } from 'react';
import { gsap, prefersReducedMotion, useGSAP } from '../../animations/gsap';
import { converge, drawLines, revealOnScroll, useScrollMotion } from '../../animations/scrollAnimations';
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

export function Introduction({ mediaRef, revealed }: IntroductionProps) {
  const root = useRef<HTMLElement>(null);
  const { images, messages, labels } = wedding;

  // Hand-over: the photo is already in place; the paper fade and the names arrive.
  useGSAP(
    () => {
      if (!revealed) return;
      const reduce = prefersReducedMotion();
      gsap
        .timeline({ defaults: { ease: 'power3.out' } })
        .to('[data-intro-fade]', { opacity: 1, duration: reduce ? 0.4 : 1.8, ease: 'power1.inOut' }, 0)
        .fromTo(
          '[data-intro-item]',
          { opacity: 0, y: reduce ? 0 : 26 },
          { opacity: 1, y: 0, duration: reduce ? 0.5 : 1.4, stagger: reduce ? 0 : 0.14 },
          reduce ? 0 : 0.3,
        );
    },
    { scope: root, dependencies: [revealed] },
  );

  // While scrolling away, the photograph drifts slower than the page and the names lift off.
  useScrollMotion(
    root,
    () => {
      const scrollTrigger = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.5 };
      gsap.to('[data-intro-photo]', { yPercent: 14, ease: 'none', scrollTrigger });
      gsap.to('[data-intro-copy]', { yPercent: -12, opacity: 0.2, ease: 'none', scrollTrigger });
    },
    [revealed],
  );

  return (
    <section
      ref={root}
      id="introduction"
      aria-labelledby="intro-title"
      className="relative isolate min-h-svh overflow-hidden bg-ivory lg:grid lg:grid-cols-[1fr_54vw]"
    >
      {/* Photograph */}
      <div
        ref={mediaRef}
        className="absolute inset-0 overflow-hidden lg:relative lg:col-start-2 lg:row-start-1 lg:min-h-svh"
        style={{ opacity: revealed ? 1 : 0 }}
      >
        <div data-intro-photo className="absolute inset-0 will-change-transform">
          <ResponsiveImage image={images.hero} sizes={HERO_SIZES} priority className="h-full w-full object-cover" />
        </div>
        {/* The photograph dissolves into paper: from below on phones, from the left on desktop. */}
        <div
          data-intro-fade
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-0 [background:linear-gradient(to_top,var(--color-ivory)_0%,var(--color-ivory)_14%,rgb(246_241_232/0.86)_30%,rgb(246_241_232/0)_56%)] lg:[background:linear-gradient(to_right,var(--color-ivory)_0%,rgb(246_241_232/0)_30%),linear-gradient(to_top,var(--color-ivory)_0%,rgb(246_241_232/0)_18%)]"
        />
      </div>

      {/* Names */}
      <div
        data-intro-copy
        className="relative z-10 flex min-h-svh flex-col items-center justify-between px-6 pt-[max(1.75rem,env(safe-area-inset-top))] pb-[max(2rem,6svh)] text-center lg:col-start-1 lg:row-start-1 lg:items-start lg:justify-center lg:py-24 lg:pr-10 lg:pl-[8vw] lg:text-left"
      >
        <p data-intro-item className="eyebrow text-ink lg:text-gold-deep" style={{ opacity: 0 }}>
          {messages.heroEyebrow}
        </p>

        <div className="flex flex-col items-center lg:mt-10 lg:items-start">
          <h1
            id="intro-title"
            tabIndex={-1}
            className="display text-[clamp(3.75rem,17.5vw,9rem)] text-ink outline-none"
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
            className="eyebrow mt-7 flex items-center gap-4 text-ink-soft lg:mt-10"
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
            className="mt-8 flex flex-col items-center gap-2 text-ink-soft lg:mt-16 lg:items-start"
            style={{ opacity: 0 }}
          >
            <span className="eyebrow text-[0.6rem]">{labels.scroll}</span>
            <span className="scroll-cue h-10 w-px overflow-hidden bg-ink/10">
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
    if (portraits) converge('[data-portrait="0"]', '[data-portrait="1"]', root.current);
  });

  return (
    <section ref={root} aria-label={messages.introduction} className="paper relative px-6 pt-10 pb-24 lg:pt-28 lg:pb-36">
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
                  <ResponsiveImage
                    image={image}
                    sizes="(min-width: 1024px) 22vw, 46vw"
                    className="h-full w-full object-cover"
                  />
                </div>
                <figcaption className="lede mt-4 text-center text-[1.2rem] text-ink-soft">{name}</figcaption>
              </figure>
            );
          })}
      </div>
    </section>
  );
}
