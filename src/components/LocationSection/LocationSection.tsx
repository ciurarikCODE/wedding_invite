import { useRef } from 'react';
import { frameToFullBleed, parallax, printReveal, useScrollMotion } from '../../animations/scrollAnimations';
import type { Venue } from '../../config/wedding.config';
import type { EventName } from '../../lib/analytics';
import { googleMapsUrl } from '../../lib/maps';
import { venueDateTime } from '../../lib/wedding';
import { ResponsiveImage } from '../ResponsiveImage/ResponsiveImage';
import { MapsButton } from './MapsButton';

interface LocationSectionProps {
  id: string;
  venue: Venue;
  /**
   * The surface the scene emerges from. "light": a framed print on the ivory paper widens
   * into the cinematic scene. "dark": the scene fades up out of the night.
   */
  matte: 'light' | 'dark';
  /** Text placement on large screens. */
  align?: 'center' | 'start';
  /** The next section overlaps this one (the closing arch) — keep the details clear of it. */
  overlapBelow?: boolean;
  /** Counted in the visit statistics when the Maps button is tapped. */
  mapsEvent: EventName;
}

/** Venue names longer than this are set smaller so they stay a title, not a paragraph. */
const LONG_NAME = 30;

/**
 * A full-bleed cinematic venue scene: photograph with slow parallax, a warm gradient
 * that melts into the night tone below, a soft vignette where the text sits, and the
 * venue details printed over it.
 */
export function LocationSection({ id, venue, matte, align = 'center', overlapBelow = false, mapsEvent }: LocationSectionProps) {
  const root = useRef<HTMLElement>(null);
  const titleId = `${id}-title`;
  const start = align === 'start';
  const longName = venue.name.length > LONG_NAME;

  useScrollMotion(root, () => {
    frameToFullBleed('[data-frame]', root.current, { fromScale: matte === 'light' ? 0.84 : 0.92 });
    parallax('[data-photo]', root.current, { from: -7, to: 7 });
    printReveal('[data-print]', { start: 'clamp(top 88%)' });
  });

  return (
    <section
      ref={root}
      id={id}
      aria-labelledby={titleId}
      // Light: transparent, so the print lies on the page's own paper.
      className={`relative isolate overflow-hidden ${matte === 'dark' ? 'paper-night' : ''}`}
    >
      {/* Scene */}
      <div
        data-frame
        className={`absolute inset-0 overflow-hidden bg-night will-change-transform ${
          matte === 'light' ? 'shadow-[0_2.5rem_5rem_-2rem_rgb(42_36_31/0.45)]' : ''
        }`}
      >
        <div data-photo className="absolute inset-x-0 -top-[9%] h-[118%] will-change-transform">
          <ResponsiveImage image={venue.image} sizes="100vw" className="h-full w-full object-cover" />
        </div>
        <div aria-hidden="true" className="absolute inset-0 bg-night/15" />
        <div
          aria-hidden="true"
          className="absolute inset-0 [background:linear-gradient(to_top,var(--color-night)_0%,rgb(27_23_20/0.88)_22%,rgb(27_23_20/0.32)_56%,rgb(27_23_20/0.08)_100%)]"
        />
        {/* A soft pool of shade behind the text: legible type, luminous photograph. */}
        <div
          aria-hidden="true"
          className={`absolute inset-0 [background:radial-gradient(95%_48%_at_50%_70%,rgb(27_23_20/0.5),rgb(27_23_20/0)_100%)] ${
            start
              ? 'lg:[background:radial-gradient(60%_70%_at_18%_72%,rgb(27_23_20/0.62),rgb(27_23_20/0)_100%)]'
              : 'lg:[background:radial-gradient(52%_48%_at_50%_66%,rgb(27_23_20/0.5),rgb(27_23_20/0)_100%)]'
          }`}
        />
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
          data-print
          className={`mx-auto flex w-full max-w-3xl flex-col items-center py-2 text-center ${
            start ? 'lg:mx-0 lg:max-w-xl lg:items-start lg:text-left' : ''
          }`}
        >
          <p className="eyebrow text-champagne">{venue.title}</p>

          <h2
            id={titleId}
            className={`display mt-5 text-balance [text-shadow:0_2px_28px_rgb(27_23_20/0.45)] ${
              longName
                ? 'max-w-[18ch] text-[clamp(2.4rem,9.6vw,4.9rem)] leading-[0.98]'
                : 'text-[clamp(2.9rem,12vw,6.25rem)]'
            }`}
          >
            {venue.name}
          </h2>

          <p className="mt-8 flex items-center gap-5">
            <span aria-hidden="true" className="h-px w-10 bg-gold" />
            <time
              dateTime={venueDateTime(venue)}
              className="display tabular text-[clamp(2.4rem,9vw,3.6rem)] [text-shadow:0_2px_24px_rgb(27_23_20/0.4)]"
            >
              {venue.time}
            </time>
            <span aria-hidden="true" className="h-px w-10 bg-gold" />
          </p>

          <address className="mt-6 text-[1rem] leading-relaxed tracking-[0.04em] text-ivory/90 not-italic">
            {venue.address.map((line) => (
              <span key={line} className="block">
                {line}
              </span>
            ))}
          </address>

          {venue.details?.map((detail) => (
            <p key={detail} className="lede mt-4 max-w-[36ch] text-[1.2rem] text-ivory/80">
              {detail}
            </p>
          ))}

          <div className="mt-8">
            <MapsButton href={googleMapsUrl(venue)} venueName={venue.name} event={mapsEvent} />
          </div>
        </div>
      </div>
    </section>
  );
}
