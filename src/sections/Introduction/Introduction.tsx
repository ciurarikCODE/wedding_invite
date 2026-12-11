import { type RefObject, useRef } from 'react';
import { gsap, prefersReducedMotion, useGSAP } from '../../animations/gsap';
import { useScrollMotion } from '../../animations/scrollAnimations';
import { Countdown } from '../../components/Countdown/Countdown';
import { ResponsiveImage } from '../../components/ResponsiveImage/ResponsiveImage';
import { ScrollHint } from '../../components/ScrollHint/ScrollHint';
import { wedding } from '../../config/wedding.config';
import { HERO_SIZES } from '../../lib/images';
import { coupleNames, weddingDate } from '../../lib/wedding';

interface IntroductionProps {
  /** The photo frame — it dissolves in as the invitation gives way (see animations/invitation.ts). */
  mediaRef: RefObject<HTMLDivElement | null>;
  /** True once the invitation has handed over to the page. */
  revealed: boolean;
  /** id of the next section (target of the scroll indicator). */
  nextId: string;
}

/**
 * The first page: the couple's photograph, their names, the date and the countdown,
 * with a quiet scroll indicator at the foot.
 * Phones: the photograph fills the top of the screen and dissolves into the paper
 * where the names begin, so the text never sits on the couple.
 * Desktop: names on the left, the photograph on the right dissolving towards them.
 */
export function Introduction({ mediaRef, revealed, nextId }: IntroductionProps) {
  const root = useRef<HTMLElement>(null);
  const { images, messages, labels } = wedding;

  // Hand-over: the photograph is (almost) in place; the names, the date and the countdown
  // arrive softly, one line after another, without competing with it.
  useGSAP(
    () => {
      if (!revealed) return;
      const reduce = prefersReducedMotion();
      gsap.fromTo(
        '[data-intro-item]',
        { opacity: 0, y: reduce ? 0 : 14 },
        {
          opacity: 1,
          y: 0,
          duration: reduce ? 0.5 : 1.5,
          ease: 'power2.out',
          stagger: reduce ? 0 : 0.14,
          delay: reduce ? 0 : 0.25,
        },
      );
    },
    { scope: root, dependencies: [revealed] },
  );

  // While scrolling away, the photograph drifts slower than the page and the names lift off;
  // the scroll indicator bows out as soon as the visitor starts scrolling.
  useScrollMotion(
    root,
    () => {
      const scrollTrigger = { trigger: root.current, start: 'top top', end: 'bottom top', scrub: 0.5 };
      gsap.to('[data-intro-photo]', { yPercent: 12, ease: 'none', scrollTrigger });
      gsap.to('[data-intro-copy]', { yPercent: -10, opacity: 0.15, ease: 'none', scrollTrigger });
      gsap.to('[data-scroll-hint]', {
        opacity: 0,
        ease: 'none',
        scrollTrigger: { trigger: root.current, start: 'top top', end: '+=140', scrub: 0.3 },
      });
    },
    [revealed],
  );

  return (
    <section
      ref={root}
      id="introduction"
      aria-labelledby="intro-title"
      className="relative isolate flex min-h-svh flex-col overflow-hidden lg:grid lg:grid-cols-[minmax(0,1fr)_54vw]"
    >
      {/* Photograph — takes whatever height the text leaves free. Hidden by a class (not an
          inline style) so React never overrides the opacity GSAP gives it during the dissolve. */}
      <div
        ref={mediaRef}
        className={`intro-media relative min-h-[40svh] flex-1 overflow-hidden lg:col-start-2 lg:row-start-1 lg:min-h-svh ${
          revealed ? '' : 'opacity-0'
        }`}
      >
        <div data-intro-photo className="absolute inset-0 will-change-transform">
          <ResponsiveImage image={images.hero} sizes={HERO_SIZES} priority className="h-full w-full object-cover" />
        </div>
      </div>

      {/* Names, date and countdown — on phones they rise into the photograph's dissolve. */}
      <div
        data-intro-copy
        className="relative z-10 -mt-[6svh] flex flex-col items-center px-6 pb-[max(0.25rem,env(safe-area-inset-bottom))] text-center lg:col-start-1 lg:row-start-1 lg:mt-0 lg:justify-center lg:py-24 lg:pr-10 lg:pl-[8vw] lg:text-left"
      >
        <div className="flex flex-col items-center lg:items-start">
          <p data-intro-item className="eyebrow text-gold-deep" style={{ opacity: 0 }}>
            {messages.heroEyebrow}
          </p>

          <h1
            id="intro-title"
            tabIndex={-1}
            className="display mt-3 text-[clamp(3.1rem,min(16.5vw,11.5svh),9rem)] text-ink outline-none lg:mt-8 lg:text-[clamp(4rem,min(calc(8vw-0.75rem),15svh),8.5rem)]"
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
            className="eyebrow mt-[clamp(0.9rem,2.4svh,1.5rem)] flex items-center gap-4 text-ink-soft lg:mt-9"
            style={{ opacity: 0 }}
          >
            <span>{weddingDate.weekday}</span>
            <span aria-hidden="true" className="h-px w-8 bg-gold" />
            <time dateTime={weddingDate.iso}>{weddingDate.medium}</time>
          </p>

          {/* The countdown takes the place the old "scroll" label had. */}
          <div data-intro-item className="mt-[clamp(1rem,2.8svh,1.75rem)] lg:mt-10" style={{ opacity: 0 }}>
            <Countdown />
          </div>
        </div>

        <div
          data-intro-item
          className="mt-[clamp(0.5rem,1.8svh,1.25rem)] lg:absolute lg:bottom-[max(1.25rem,3.5svh)] lg:left-[calc(8vw-0.9rem)] lg:mt-0"
          style={{ opacity: 0 }}
        >
          <ScrollHint targetId={nextId} label={labels.scroll} />
        </div>
      </div>
    </section>
  );
}
