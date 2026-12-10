import { useRef } from 'react';
import {
  drawLines,
  focusReveal,
  parallax,
  revealOnScroll,
  settle,
  useScrollMotion,
} from '../../animations/scrollAnimations';
import { Countdown } from '../../components/Countdown/Countdown';
import { ResponsiveImage } from '../../components/ResponsiveImage/ResponsiveImage';
import { wedding } from '../../config/wedding.config';
import { coupleTitle, weddingDate } from '../../lib/wedding';

export function WeddingDate() {
  const root = useRef<HTMLElement>(null);
  const { images, messages } = wedding;

  useScrollMotion(root, () => {
    revealOnScroll('[data-reveal]');
    revealOnScroll('[data-count-unit]', { y: 14, stagger: 0.14 });
    focusReveal('[data-focus]');
    drawLines('[data-line-x]', { axis: 'x' });
    parallax('[data-date-photo]', '[data-date-frame]', { from: -7, to: 7 });
    // Same element, different transform component (scale vs yPercent): no conflict.
    settle('[data-date-photo]', { from: 1.08 });
  });

  return (
    <section ref={root} id="date" aria-labelledby="date-title" className="relative px-6 pt-8 pb-28 lg:pt-20 lg:pb-40">
      <div className="mx-auto grid max-w-6xl items-center gap-16 lg:grid-cols-[minmax(0,25rem)_1fr] lg:gap-28">
        {/* Arched photograph with an offset gold arch, like a printed frame */}
        <div className="relative mx-auto w-[min(74vw,22rem)] lg:mx-0 lg:w-full">
          <div aria-hidden="true" className="arch absolute inset-0 translate-x-3 -translate-y-3 border border-gold/45" />
          <div data-date-frame className="arch relative aspect-[3/4.3] overflow-hidden bg-champagne">
            <div data-date-photo className="absolute inset-x-0 -top-[8%] h-[116%] will-change-transform">
              <ResponsiveImage
                image={images.together}
                sizes="(min-width: 1024px) 25rem, 74vw"
                className="h-full w-full object-cover"
              />
            </div>
          </div>
        </div>

        {/* The date, set like engraved stationery */}
        <div className="flex flex-col items-center text-center lg:items-start lg:text-left">
          <p data-reveal className="eyebrow text-gold-deep">
            {messages.dateEyebrow}
          </p>

          <h2 id="date-title" className="mt-7">
            <time dateTime={weddingDate.iso} className="flex flex-col items-center lg:items-start">
              <span data-reveal className="lede text-[clamp(1.5rem,5.4vw,2.1rem)] text-ink-soft">
                {weddingDate.weekday}
              </span>
              <span data-focus className="display tabular text-[clamp(7.5rem,36vw,13rem)] leading-[0.82] text-ink">
                {weddingDate.day}
              </span>
              <span data-reveal className="mt-4 flex items-center gap-4 text-[clamp(2.1rem,8.4vw,3.4rem)] text-ink">
                <span className="display italic">{weddingDate.month}</span>
                <span aria-hidden="true" className="h-px w-10 bg-gold" />
                <span className="display tabular">{weddingDate.year}</span>
              </span>
            </time>
          </h2>

          <span data-line-x aria-hidden="true" className="hairline-h mt-10 w-40 text-gold" />

          <p data-reveal className="eyebrow mt-10 text-ink">
            {coupleTitle}
          </p>
          <p
            data-reveal
            className="mt-5 max-w-[34ch] font-serif text-[1.3rem] leading-[1.55] text-pretty text-ink-soft lg:text-[1.4rem]"
          >
            {messages.dateMessage}
          </p>

          <div className="mt-14 w-full">
            <Countdown />
          </div>
        </div>
      </div>
    </section>
  );
}
