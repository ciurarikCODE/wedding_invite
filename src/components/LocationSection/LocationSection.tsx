import { useRef } from 'react';
import { frameToFullBleed, parallax, revealOnScroll, useScrollMotion } from '../../animations/scrollAnimations';
import type { Venue } from '../../config/wedding.config';
import { googleMapsUrl } from '../../lib/maps';
import { venueDateTime } from '../../lib/wedding';
import { ResponsiveImage } from '../ResponsiveImage/ResponsiveImage';
import { MapsButton } from './MapsButton';

interface LocationSectionProps {
  id: string;
  venue: Venue;
  /**
   * The surface the scene emerges from. "light": a framed print on ivory paper widens
   * into the cinematic scene. "dark": the scene fades up out of the night.
   */
  matte: 'light' | 'dark';
  /** Text placement on large screens. */
  align?: 'center' | 'start';
  /** The next section overlaps this one (the closing arch) — keep the details clear of it. */
  overlapBelow?: boolean;
}

/**
 * A full-bleed cinematic venue scene: photograph with slow parallax, a warm gradient
 * for legibility that melts into the night tone below, and the venue details.
 */
export function LocationSection({ id, venue, matte, align = 'center', overlapBelow = false }: LocationSectionProps) {
  const root = useRef<HTMLElement>(null);
  const titleId = `${id}-title`;

  useScrollMotion(root, () => {
    frameToFullBleed('[data-frame]', root.current, { fromScale: matte === 'light' ? 0.84 : 0.92 });
    parallax('[data-photo]', root.current, { from: -7, to: 7 });
    revealOnScroll('[data-reveal]', { start: 'clamp(top 92%)' });
  });

  const start = align === 'start';

  return (
    <section
      ref={root}
      id={id}
      aria-labelledby={titleId}
      className={`relative isolate overflow-hidden ${matte === 'light' ? 'paper' : 'bg-night'}`}
    >
      {/* Scene */}
      <div data-frame className="absolute inset-0 overflow-hidden bg-night will-change-transform">
        <div data-photo className="absolute inset-x-0 -top-[9%] h-[118%] will-change-transform">
          <ResponsiveImage image={venue.image} sizes="100vw" className="h-full w-full object-cover" />
        </div>
        <div aria-hidden="true" className="absolute inset-0 bg-night/20" />
        <div
          aria-hidden="true"
          className="absolute inset-0 [background:linear-gradient(to_top,var(--color-night)_0%,rgb(27_23_20/0.9)_24%,rgb(27_23_20/0.35)_58%,rgb(27_23_20/0.05)_100%)]"
        />
        {start && (
          <div
            aria-hidden="true"
            className="absolute inset-0 hidden lg:block [background:linear-gradient(to_right,rgb(27_23_20/0.7)_0%,rgb(27_23_20/0)_62%)]"
          />
        )}
      </div>

      {/* Details */}
      <div
        className={`relative z-10 flex min-h-[115svh] flex-col justify-end px-6 pt-[45svh] text-ivory ${
          overlapBelow
            ? 'pb-[calc(max(5rem,12svh)+14svh)] lg:pb-[calc(max(5rem,12svh)+18svh)]'
            : 'pb-[max(5rem,12svh)]'
        } ${start ? 'lg:px-[8vw]' : ''}`}
      >
        <div
          className={`mx-auto flex w-full max-w-3xl flex-col items-center text-center ${
            start ? 'lg:mx-0 lg:max-w-xl lg:items-start lg:text-left' : ''
          }`}
        >
          <p data-reveal className="eyebrow text-champagne">
            {venue.title}
          </p>

          <h2 id={titleId} data-reveal className="display mt-5 text-[clamp(2.9rem,12vw,6.25rem)] text-balance">
            {venue.name}
          </h2>

          <p data-reveal className="mt-8 flex items-center gap-5">
            <span aria-hidden="true" className="h-px w-10 bg-gold" />
            <time dateTime={venueDateTime(venue)} className="display tabular text-[clamp(2.4rem,9vw,3.6rem)]">
              {venue.time}
            </time>
            <span aria-hidden="true" className="h-px w-10 bg-gold" />
          </p>

          <address data-reveal className="mt-7 text-[0.95rem] leading-relaxed tracking-[0.04em] text-ivory/85 not-italic">
            {venue.address.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>

          {venue.details?.map((detail) => (
            <p key={detail} data-reveal className="lede mt-4 max-w-[36ch] text-[1.2rem] text-ivory/75">
              {detail}
            </p>
          ))}

          <div data-reveal className="mt-10">
            <MapsButton href={googleMapsUrl(venue)} venueName={venue.name} />
          </div>
        </div>
      </div>
    </section>
  );
}
