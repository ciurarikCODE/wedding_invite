import { MapPin } from 'lucide-react';
import { wedding } from '../../config/wedding.config';

interface MapsButtonProps {
  href: string;
  venueName: string;
}

/** Opens the venue in Google Maps (the app on Android/iOS when installed, otherwise the browser). */
export function MapsButton({ href, venueName }: MapsButtonProps) {
  const { labels } = wedding;
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="group inline-flex min-h-12 items-center gap-3 rounded-full border border-ivory/50 px-7 py-3 text-ivory transition-[background-color,color,border-color] duration-500 ease-silk hover:border-ivory hover:bg-ivory hover:text-ink focus-visible:bg-ivory focus-visible:text-ink active:bg-ivory active:text-ink"
    >
      <MapPin
        aria-hidden="true"
        className="size-[1.05rem] shrink-0 transition-transform duration-500 ease-silk group-hover:-translate-y-0.5"
        strokeWidth={1.4}
      />
      <span className="eyebrow tracking-[0.22em]">{labels.openInMaps}</span>
      <span className="sr-only">
        {' '}
        — {venueName} ({labels.opensInNewTab})
      </span>
    </a>
  );
}
