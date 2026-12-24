/**
 * Visit statistics (Umami Cloud — wedding.config.ts → `analytics`). Off until a Website ID is
 * set, and never on the couple's own computer (localhost / home network) or in `npm run dev`.
 *
 * What the couple sees in Umami:
 *   • visitors and page views — people who opened the link (Umami counts these itself);
 *   • the events below, each sent at most once per visit, so a count is a number of visits
 *     (a guest who taps the calendar button three times is counted once).
 *
 * The guest's name in a personal link (?to=…) is never sent (`data-exclude-search`), and Umami
 * sets no cookies. Opening the link once with ?fara-statistici leaves that browser out for good
 * (the couple's own visits); ?cu-statistici counts it again.
 */
import { wedding } from '../config/wedding.config';

/** Event names exactly as they appear in Umami's "Events" list. */
export const EVENTS = {
  opened: 'Invitație deschisă',
  reachedStory: 'A ajuns la: părinți și nași',
  reachedChurch: 'A ajuns la: biserica',
  reachedReception: 'A ajuns la: restaurantul',
  reachedClosing: 'A ajuns la: final',
  reachedEnd: 'A derulat până jos',
  mapsChurch: 'Google Maps: biserica',
  mapsReception: 'Google Maps: restaurantul',
  calendar: 'Adaugă în calendar',
  musicOff: 'Muzică oprită',
  musicOn: 'Muzică pornită',
} as const;

export type EventName = (typeof EVENTS)[keyof typeof EVENTS];
type EventData = Record<string, string | number>;

interface Umami {
  track(event: string, data?: EventData): void;
}

declare global {
  interface Window {
    umami?: Umami;
  }
}

const UMAMI_CLOUD = 'https://cloud.umami.is/script.js';
/** Umami's own switch: while set, this browser is not counted. */
const OPT_OUT_KEY = 'umami.disabled';
/** The couple's computer and home network: previews there are never counted. */
const LOCAL_HOST = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/;

let enabled = false;
const sent = new Set<EventName>();
/** Events from before the script finished loading (it loads after the page). */
const waiting: [EventName, EventData | undefined][] = [];

function rememberOptOut() {
  const params = new URLSearchParams(location.search);
  try {
    if (params.has('fara-statistici')) localStorage.setItem(OPT_OUT_KEY, '1');
    if (params.has('cu-statistici')) localStorage.removeItem(OPT_OUT_KEY);
  } catch {
    // Storage blocked: nothing to remember.
  }
}

/** Loads Umami (published site only). Call once, at start-up. */
export function initAnalytics() {
  const { umamiWebsiteId, scriptUrl = UMAMI_CLOUD } = wedding.analytics;
  if (!umamiWebsiteId || !import.meta.env.PROD || LOCAL_HOST.test(location.hostname)) return;
  rememberOptOut();
  enabled = true;

  const script = document.createElement('script');
  script.defer = true;
  script.src = scriptUrl;
  script.dataset.websiteId = umamiWebsiteId;
  // Page addresses are counted without "?to=Name": guests' names stay out of the statistics.
  script.dataset.excludeSearch = 'true';
  script.addEventListener('load', () => {
    for (const [event, data] of waiting.splice(0)) window.umami?.track(event, data);
  });
  document.head.append(script);
}

/** Counts `event` for this visit (once — repeats are ignored). */
export function track(event: EventName, data?: EventData) {
  if (!enabled || sent.has(event)) return;
  sent.add(event);
  if (window.umami) window.umami.track(event, data);
  else waiting.push([event, data]);
}

/** Counts each element's event the first time it is on screen as `options` define. */
function watch(milestones: [string, EventName][], options: IntersectionObserverInit): IntersectionObserver {
  const events = new Map<Element, EventName>();
  for (const [selector, event] of milestones) {
    const element = document.querySelector(selector);
    if (element) events.set(element, event);
  }
  const observer = new IntersectionObserver((entries) => {
    for (const entry of entries) {
      if (!entry.isIntersecting) continue;
      const event = events.get(entry.target);
      if (event) track(event);
      observer.unobserve(entry.target);
    }
  }, options);
  for (const element of events.keys()) observer.observe(element);
  return observer;
}

/**
 * How far the guest read. Each part of the invitation counts once it is well on screen (its top
 * past the upper 60% of the screen); the end — the calendar button, the page's last element,
 * which can never rise that high — once it is fully in view. Call when the page is shown;
 * returns a cleanup.
 */
export function trackReading(): () => void {
  if (!enabled || !('IntersectionObserver' in window)) return () => {};
  const parts = watch(
    [
      ['#story', EVENTS.reachedStory],
      ['#ceremony', EVENTS.reachedChurch],
      ['#reception', EVENTS.reachedReception],
      ['#closing', EVENTS.reachedClosing],
    ],
    { rootMargin: '0px 0px -40% 0px' },
  );
  const end = watch([['[data-track-end]', EVENTS.reachedEnd]], { threshold: 1 });
  return () => {
    parts.disconnect();
    end.disconnect();
  };
}
