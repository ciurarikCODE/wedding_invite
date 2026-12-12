import { type CSSProperties, type RefObject, useRef } from 'react';
import { gsap, prefersReducedMotion, useGSAP } from '../../animations/gsap';
import { useScrollMotion } from '../../animations/scrollAnimations';
import { Countdown } from '../../components/Countdown/Countdown';
import { ResponsiveImage } from '../../components/ResponsiveImage/ResponsiveImage';
import { ScrollHint } from '../../components/ScrollHint/ScrollHint';
import { wedding } from '../../config/wedding.config';
import { HERO_SIZES } from '../../lib/images';
import { coupleNames, weddingDate } from '../../lib/wedding';

interface IntroductionProps {
  /** The photograph's frame — the invitation's photograph becomes it (see animations/invitation.ts). */
  mediaRef: RefObject<HTMLDivElement | null>;
  /** True once the invitation has handed over to the page. */
  revealed: boolean;
  /** id of the next section (target of the scroll indicator). */
  nextId: string;
}

/**
 * The first page: the couple's photograph fills it — the same print that came out of the
 * envelope, grown to the size of the screen — and stays as its background. Once it is
 * there, its lower part gives way to the paper (the photograph still shows through), and
 * the names, the date and the countdown appear there, with a quiet scroll indicator at
 * the foot; below, the page continues on the same sheet of paper.
 * Phones and desktop alike: the couple's faces in the upper part, the text centred below.
 */
export function Introduction({ mediaRef, revealed, nextId }: IntroductionProps) {
  const root = useRef<HTMLElement>(null);
  const veil = useRef<HTMLDivElement>(null);
  const { images, messages, labels } = wedding;
  // The photograph's frame covers the page the way `object-fit: cover` would, kept on the
  // same point of the photograph as its own crop (`images.hero.position`).
  const [focusX = 50, focusY = 50] = (images.hero.position ?? '').split(' ').map((v) => parseFloat(v));
  const focus = { '--fx': focusX / 100, '--fy': focusY / 100 } as CSSProperties;

  // Hand-over: the photograph is in place. Its lower part slowly gives way to the paper
  // while the names, the date and the countdown arrive, one line after another.
  useGSAP(
    () => {
      if (!revealed) return;
      const reduce = prefersReducedMotion();
      gsap.to(veil.current, { '--veil': 1, duration: reduce ? 0.5 : 1.4, ease: 'sine.inOut' });
      gsap.fromTo(
        '[data-intro-item]',
        { opacity: 0, y: reduce ? 0 : 12 },
        {
          opacity: 1,
          y: 0,
          duration: reduce ? 0.5 : 1.1,
          ease: 'power2.out',
          stagger: reduce ? 0 : 0.12,
          delay: reduce ? 0 : 0.2,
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
      className="relative isolate flex min-h-svh flex-col justify-end overflow-hidden"
    >
      {/* Photograph — the whole page. The outer layer holds the dissolve into the paper (it
          stays put), the middle one drifts on scroll, the inner one is the photograph's
          frame. That frame is hidden by a class (not an inline style) so React never
          overrides the opacity GSAP gives it during the hand-over. */}
      <div ref={veil} className="intro-media absolute inset-0 overflow-hidden">
        <div data-intro-photo className="intro-photo-frame absolute inset-0 will-change-transform">
          <div ref={mediaRef} className={`intro-photo ${revealed ? '' : 'opacity-0'}`} style={focus}>
            <ResponsiveImage image={images.hero} sizes={HERO_SIZES} priority className="h-full w-full object-cover" />
          </div>
        </div>
      </div>

      {/* Names, date and countdown — below the couple, where the photograph gives way to the paper. */}
      <div
        data-intro-copy
        className="relative z-10 flex flex-col items-center px-6 pt-[44svh] pb-[max(0.25rem,env(safe-area-inset-bottom))] text-center short:pt-[42svh] lg:pt-[50svh] lg:pb-[max(0.5rem,1.5svh)]"
      >
        {/* Larger and firmer than the other spaced capitals: it lies over the photograph. (No
            halo: over the darker hair it shows as a blur.) The tighter line keeps the page's
            height, so the scroll cue still fits on small phones. */}
        <p
          data-intro-item
          className="eyebrow text-[0.9375rem] leading-[1.2] font-medium text-gold-deep lg:text-base"
          style={{ opacity: 0 }}
        >
          {messages.heroEyebrow}
        </p>

        <h1
          id="intro-title"
          tabIndex={-1}
          className="display mt-3 text-[clamp(3.1rem,min(16.5vw,11.5svh),9rem)] text-ink outline-none lg:mt-5 lg:flex lg:items-baseline lg:justify-center lg:gap-[0.3em] lg:text-[clamp(3.6rem,min(6.2vw,11svh),7.25rem)]"
        >
          <span data-intro-item className="block" style={{ opacity: 0 }}>
            {coupleNames[0]}
          </span>
          <span
            data-intro-item
            className="block font-serif text-[0.5em] leading-[1.15] font-light text-gold italic"
            style={{ opacity: 0 }}
          >
            {labels.and}
          </span>
          <span data-intro-item className="block" style={{ opacity: 0 }}>
            {coupleNames[1]}
          </span>
        </h1>

        {/* The date is the headline under the names; the countdown below it is only a small touch. */}
        <p
          data-intro-item
          className="mt-[clamp(1rem,2.6svh,1.6rem)] flex flex-col items-center short:mt-3 lg:mt-7"
          style={{ opacity: 0 }}
        >
          <span className="eyebrow flex items-center gap-3 text-gold-deep">
            <span aria-hidden="true" className="h-px w-7 bg-gold/70" />
            {weddingDate.weekday}
            <span aria-hidden="true" className="h-px w-7 bg-gold/70" />
          </span>
          <time
            dateTime={weddingDate.iso}
            className="display mt-1 text-[clamp(2rem,min(9.6vw,6.2svh),2.75rem)] text-ink lg:mt-1.5 lg:text-[clamp(2.4rem,min(3.2vw,6.4svh),3.25rem)]"
          >
            {weddingDate.medium}
          </time>
        </p>

        <div data-intro-item className="mt-[clamp(0.9rem,2.4svh,1.5rem)] short:mt-3 lg:mt-6" style={{ opacity: 0 }}>
          <Countdown />
        </div>

        <div data-intro-item className="mt-[clamp(0.5rem,1.8svh,1.25rem)] short:mt-1" style={{ opacity: 0 }}>
          <ScrollHint targetId={nextId} label={labels.scroll} />
        </div>
      </div>
    </section>
  );
}
