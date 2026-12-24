/**
 * Visit statistics, written to the couple's own Google Sheet (wedding.config.ts → `analytics`;
 * the sheet's receiving script is stats/statistici.gs, setup in README → Statistics). Off until
 * that script's address is set, and never on the couple's own computer (localhost / home
 * network) or in `npm run dev`.
 *
 * Every event becomes a row in the sheet's "Vizite" tab: time, an anonymous visitor code, a visit
 * code, the event, a detail and the kind of device. The "Rezumat" tab adds them up. Each event is
 * sent at most once per visit, so a count is a number of visits (a guest who taps the calendar
 * button three times counts once). The visitor code is random and kept only in the guest's
 * browser, so a guest who opens the link twice is still one person. Nothing else about the guest
 * is sent: never the name from a personal link (?to=…), no cookies.
 *
 * Opening the link once with ?fara-statistici leaves that browser out for good (the couple's own
 * visits); ?cu-statistici counts it again.
 */
import { wedding } from '../config/wedding.config';

/**
 * Event names exactly as they appear in the sheet. Renaming one? Rename it in
 * stats/statistici.gs too (its "Rezumat" tab lists them), then run `setup` there again.
 */
export const EVENTS = {
  visited: 'Link deschis',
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

/** While "off", this browser is not counted (?fara-statistici / ?cu-statistici). */
const OPT_OUT_KEY = 'invitation-stats';
/** The anonymous visitor code. */
const VISITOR_KEY = 'invitation-visitor';
/** The couple's computer and home network: previews there are never counted. */
const LOCAL_HOST = /^(localhost|127\.|10\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|\[::1\])/;
/** Search-engine robots and automated browsers, which are not guests. */
const ROBOT = /bot\/|crawler|spider|slurp|headless|lighthouse/i;
/** Events that happen close together (a quick scroll) travel together. */
const BATCH_MS = 1500;

let endpoint = '';
let visitor = '';
let visit = '';
let device = '';
const sent = new Set<EventName>();
const pending: { event: EventName; detail: string }[] = [];
let timer: ReturnType<typeof setTimeout> | undefined;

/** Letters only, so the sheet never takes a code for a number or a date. */
const CODE_LETTERS = 'abcdefghijkmnpqrstuvwxyz';

function randomCode(length: number): string {
  const bytes = crypto.getRandomValues(new Uint8Array(length));
  return Array.from(bytes, (byte) => CODE_LETTERS[byte % CODE_LETTERS.length]).join('');
}

/** Remembers ?fara-statistici / ?cu-statistici and says whether this browser is left out. */
function optedOut(): boolean {
  const params = new URLSearchParams(location.search);
  try {
    if (params.has('fara-statistici')) localStorage.setItem(OPT_OUT_KEY, 'off');
    if (params.has('cu-statistici')) localStorage.removeItem(OPT_OUT_KEY);
    return localStorage.getItem(OPT_OUT_KEY) === 'off';
  } catch {
    // Storage blocked: only this visit's address can say.
    return params.has('fara-statistici');
  }
}

function visitorCode(): string {
  try {
    let code = localStorage.getItem(VISITOR_KEY);
    if (!code) {
      code = randomCode(8);
      localStorage.setItem(VISITOR_KEY, code);
    }
    return code;
  } catch {
    // Storage blocked: this visit counts as a new person.
    return randomCode(8);
  }
}

function deviceKind(): string {
  const ua = navigator.userAgent;
  if (/iPad/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'iPad';
  if (/iPhone|iPod/.test(ua)) return 'iPhone';
  if (/Android/.test(ua)) return /Mobile/.test(ua) ? 'Android' : 'Tabletă Android';
  return 'Calculator';
}

/** Sends the waiting events now (also when the guest leaves: the request outlives the page). */
function send() {
  clearTimeout(timer);
  if (!pending.length) return;
  const body = JSON.stringify({ visitor, visit, device, events: pending.splice(0) });
  // A plain-text POST needs no permission from Google's server (no CORS preflight); its reply
  // can't be read, and needn't be. No cookies: the guest's own Google account stays out of it.
  fetch(endpoint, { method: 'POST', mode: 'no-cors', credentials: 'omit', keepalive: true, body }).catch(() => {
    // Offline or blocked: this visit goes uncounted.
  });
}

/** Starts counting (published site only) and counts the visit itself. Call once, at start-up. */
export function initAnalytics() {
  const out = optedOut();
  // Signed in to several Google accounts, the deploy dialog may give ".../macros/u/1/s/…/exec":
  // "/u/1" means "my second account in this browser", which a guest's browser does not have.
  const url = wedding.analytics.endpoint.replace(/\/macros\/u\/\d+\//, '/macros/');
  if (!url || !import.meta.env.PROD || LOCAL_HOST.test(location.hostname)) return;
  if (out || navigator.webdriver || ROBOT.test(navigator.userAgent)) return;
  endpoint = url;
  visitor = visitorCode();
  visit = randomCode(6);
  device = deviceKind();
  addEventListener('pagehide', send);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) send();
  });
  track(EVENTS.visited);
}

/** Counts `event` for this visit (once — repeats are ignored), with an optional detail. */
export function track(event: EventName, detail = '') {
  if (!endpoint || sent.has(event)) return;
  sent.add(event);
  pending.push({ event, detail });
  clearTimeout(timer);
  timer = setTimeout(send, BATCH_MS);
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
  if (!endpoint || !('IntersectionObserver' in window)) return () => {};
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
