import { MapPin } from 'lucide-react';
import { wedding } from '../../config/wedding.config';
import { type EventName, track } from '../../lib/analytics';

interface MapsButtonProps {
  href: string;
  venueName: string;
  /** Counted in the visit statistics when tapped. */
  event: EventName;
}

/** Opens the venue in Google Maps (the app on Android/iOS when installed, otherwise the browser). */
export function MapsButton({ href, venueName, event }: MapsButtonProps) {
  const { labels } = wedding;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      onClick={() => track(event)}
      // A tinted fill keeps the outline and label legible over any part of the photograph.
      className="group inline-flex min-h-10 items-center gap-2.5 rounded-full border border-ivory/60 bg-night/30 px-5 py-2 text-ivory transition-[background-color,color,border-color] duration-500 ease-silk hover:border-ivory hover:bg-ivory hover:text-ink focus-visible:bg-ivory focus-visible:text-ink active:bg-ivory active:text-ink"
    >
      <MapPin
        aria-hidden="true"
        className="size-[0.9rem] shrink-0 transition-transform duration-500 ease-silk group-hover:-translate-y-0.5"
        strokeWidth={1.4}
      />
      <span className="eyebrow text-[0.64rem] tracking-[0.18em]">{labels.openInMaps}</span>
      <span className="sr-only">
        {' '}
        — {venueName} ({labels.opensInNewTab})
      </span>
    </a>
  );
}
