import { CalendarPlus } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { wedding } from '../../config/wedding.config';
import { EVENTS, track } from '../../lib/analytics';
import { CALENDAR_FILE, googleCalendarUrl } from '../../lib/calendar';

type Route =
  /** iPhone, iPad, Mac: the .ics file opens in Calendar ("Add to Calendar"). */
  | { kind: 'file' }
  /**
   * Samsung phones: the .ics file is downloaded and opens in Samsung Calendar. Unlike Google Maps,
   * no calendar app takes over web links, and browsers don't let a page start the calendar's
   * "new event" screen itself — the calendar file is the one way from a page into the app.
   */
  | { kind: 'download' }
  /** Other Android phones and computers: Google Calendar's filled-in form (it syncs to the phone's calendar). */
  | { kind: 'google' }
  /** An app's built-in browser (Messenger, Instagram…): it can't reach the calendar, so guide the guest out. */
  | { kind: 'in-app'; browser: string };

/** Samsung Internet, or a Samsung model ("SM-…") in the browser's description. */
const SAMSUNG = /SamsungBrowser|SAMSUNG|\bSM-[A-Z0-9]/i;

interface UserAgentData {
  getHighEntropyValues(hints: string[]): Promise<{ model?: string }>;
}

/**
 * Chrome no longer names the phone model in its description (it says "K"); it tells it
 * only when asked (User-Agent Client Hints). Samsung models all start with "SM-".
 */
async function isSamsungPhone(): Promise<boolean> {
  if (SAMSUNG.test(navigator.userAgent)) return true;
  const data = (navigator as Navigator & { userAgentData?: UserAgentData }).userAgentData;
  try {
    const { model = '' } = (await data?.getHighEntropyValues(['model'])) ?? {};
    return /^SM-/i.test(model);
  } catch {
    return false;
  }
}

function calendarRoute(): Route {
  const ua = navigator.userAgent;
  const ios = /iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1);
  const android = /Android/.test(ua);
  // Facebook, Messenger, Instagram & co.; Android web views ("; wv)"); on iOS any web view
  // without Safari's signature — Safari, Chrome, Firefox and Safari views in apps all carry "Safari/".
  // Their downloads don't reach Calendar, and Google refuses to sign in inside them.
  const inApp =
    /FBAN|FBAV|FB_IAB|Instagram|Line\/|MicroMessenger|Snapchat|musical_ly|BytedanceWebview/.test(ua) ||
    (android && /; wv\)/.test(ua)) ||
    (ios && !/Safari\//.test(ua));
  if (inApp) return { kind: 'in-app', browser: ios ? 'Safari' : 'Chrome' };
  if (ios || /Macintosh/.test(ua)) return { kind: 'file' };
  if (android && SAMSUNG.test(ua)) return { kind: 'download' };
  return { kind: 'google' };
}

/** How each route is named in the visit statistics ("Adaugă în calendar" → mod). */
const ROUTE_LABEL: Record<Route['kind'], string> = {
  file: 'iPhone / Mac',
  download: 'Samsung',
  google: 'Google Calendar',
  'in-app': 'browserul unei aplicații',
};

/** The invitation's address, without the guest's name (?to=…), for the event's notes. */
const invitationAddress = () =>
  /^https?:$/.test(location.protocol) ? `${location.origin}${location.pathname}` : undefined;

// Same measure as the venues' Maps button; on narrow phones the label wraps onto two centred lines.
const BUTTON =
  'group inline-flex min-h-10 max-w-full items-center justify-center rounded-full border border-gold/70 px-5 py-2 text-ink transition-[background-color,color,border-color] duration-500 ease-silk hover:border-ink hover:bg-ink hover:text-ivory focus-visible:border-ink focus-visible:bg-ink focus-visible:text-ivory active:border-ink active:bg-ink active:text-ivory';

/**
 * "Add to calendar": the wedding — date, time, the church as location, both venues with
 * their addresses and map links in the notes — goes into the guest's own calendar, by the
 * route this device supports (see `Route`).
 */
export function CalendarButton() {
  const { labels, messages } = wedding;
  const [route, setRoute] = useState(calendarRoute);
  const [hint, setHint] = useState('');

  const hintRef = useRef<HTMLParagraphElement>(null);

  // Chrome on a Samsung phone only says it is one when asked — long before the guest reaches the end.
  useEffect(() => {
    if (route.kind !== 'google' || !/Android/.test(navigator.userAgent)) return;
    let active = true;
    isSamsungPhone().then((samsung) => {
      if (active && samsung) setRoute({ kind: 'download' });
    });
    return () => {
      active = false;
    };
  }, [route.kind]);

  // The hint appears below the last line of the page: bring it into view.
  useEffect(() => {
    if (!hint) return;
    const smooth = window.matchMedia('(prefers-reduced-motion: no-preference)').matches;
    hintRef.current?.scrollIntoView({ block: 'nearest', behavior: smooth ? 'smooth' : 'auto' });
  }, [hint]);

  // The icon sits in the text's first line, so a wrapped label stays centred with it.
  const content = (
    <span className="eyebrow text-center text-[0.64rem] tracking-[0.16em] text-balance">
      <CalendarPlus
        aria-hidden="true"
        className="mr-2.5 inline-block size-[0.95rem] -translate-y-px align-middle transition-transform duration-500 ease-silk group-hover:-translate-y-[3px]"
        strokeWidth={1.4}
      />
      {labels.addToCalendar}
    </span>
  );

  const count = () => track(EVENTS.calendar, { mod: ROUTE_LABEL[route.kind] });

  const guideOut = async () => {
    count();
    let copied = false;
    try {
      await navigator.clipboard.writeText(location.href);
      copied = true;
    } catch {
      // No clipboard in this web view — the guest opens the invitation from the app's menu instead.
    }
    const guide = messages.calendarInApp.replace('{browser}', route.kind === 'in-app' ? route.browser : '');
    setHint(copied ? `${messages.linkCopied} ${guide}` : guide);
  };

  return (
    <div className="flex flex-col items-center">
      {route.kind === 'file' && (
        <a href={`./${CALENDAR_FILE}`} type="text/calendar" className={BUTTON} onClick={count}>
          {content}
        </a>
      )}
      {route.kind === 'download' && (
        <a
          href={`./${CALENDAR_FILE}`}
          download={CALENDAR_FILE}
          type="text/calendar"
          className={BUTTON}
          // The file lands in the browser's downloads; say where to open it.
          onClick={() => {
            count();
            setHint(messages.calendarDownloaded.replace('{file}', CALENDAR_FILE));
          }}
        >
          {content}
        </a>
      )}
      {route.kind === 'google' && (
        <a
          href={googleCalendarUrl(invitationAddress())}
          target="_blank"
          rel="noopener noreferrer"
          className={BUTTON}
          onClick={count}
        >
          {content}
          <span className="sr-only"> ({labels.opensGoogleCalendar})</span>
        </a>
      )}
      {route.kind === 'in-app' && (
        <button type="button" onClick={guideOut} className={BUTTON}>
          {content}
        </button>
      )}
      {/* Always in the page (empty, no height) so screen readers announce the hint when it appears. */}
      <p ref={hintRef} role="status" className="calendar-hint lede mt-5 max-w-[28ch] text-[1.15rem] text-balance text-ink-soft empty:mt-0">
        {hint}
      </p>
    </div>
  );
}
