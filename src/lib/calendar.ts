/**
 * The wedding as one calendar event, built from wedding.config.ts:
 *   • `calendarIcs`        — an iCalendar file (iPhone, iPad and Mac open it straight in Calendar);
 *                            vite.config.ts publishes it as CALENDAR_FILE next to the page.
 *   • `googleCalendarUrl`  — Google Calendar's "new event" form, filled in (Android, other computers).
 *
 * Plain functions with no browser APIs: vite.config.ts runs this file in Node at build time,
 * so imports carry explicit `.ts` extensions.
 */
import { wedding, type Venue } from '../config/wedding.config.ts';
import { googleMapsUrl } from './maps.ts';

/** Published next to index.html; linked relatively, like the other assets. */
export const CALENDAR_FILE = 'nunta.ics';

const DAY_MS = 86_400_000;

const names =
  wedding.couple.order === 'bride-first'
    ? [wedding.couple.bride.firstName, wedding.couple.groom.firstName]
    : [wedding.couple.groom.firstName, wedding.couple.bride.firstName];

const title = wedding.calendar.title.replace('{couple}', `${names[0]} ${wedding.labels.and} ${names[1]}`);

/** Starts with the religious ceremony, local time at the wedding. */
const start = new Date(`${wedding.date}T${wedding.ceremony.time}:00${wedding.utcOffset}`);

/** An end time at or before the ceremony's is on the next morning. */
const end = new Date(
  new Date(`${wedding.date}T${wedding.calendar.endTime}:00${wedding.utcOffset}`).getTime() +
    (wedding.calendar.endTime <= wedding.ceremony.time ? DAY_MS : 0),
);

const venueLine = (venue: Venue) => [venue.name, ...venue.address].join(', ');

/** Where the day begins — the church. The reception is in the notes. */
const location = venueLine(wedding.ceremony);

const rsvpLine = wedding.messages.rsvp.replace(
  '{date}',
  new Intl.DateTimeFormat(wedding.locale, { timeZone: 'UTC', day: 'numeric', month: 'long', year: 'numeric' }).format(
    new Date(`${wedding.rsvpBy}T12:00:00Z`),
  ),
);

/**
 * The event's notes: each venue with its time, address and map link, the reply-by line and,
 * when known, the invitation's own address.
 */
function notes(siteUrl?: string): string {
  const venue = (v: Venue) => [`${v.title} · ${v.time}`, v.name, v.address.join(', '), googleMapsUrl(v)].join('\n');
  return [venue(wedding.ceremony), venue(wedding.reception), rsvpLine, siteUrl]
    .filter(Boolean)
    .join('\n\n');
}

/** 2027-07-25T12:00:00.000Z → 20270725T120000Z */
const utcStamp = (date: Date) => date.toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');

/** Google Calendar's prefilled "new event" form. On Android it opens in the Calendar app or the browser. */
export function googleCalendarUrl(siteUrl?: string): string {
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${utcStamp(start)}/${utcStamp(end)}`,
    details: notes(siteUrl),
    location,
  });
  // Spaces as %20 and slashes kept: the form Google's own links use.
  return `https://calendar.google.com/calendar/render?${params.toString().replace(/\+/g, '%20').replace(/%2F/g, '/')}`;
}

// ── iCalendar (RFC 5545) ─────────────────────────────────────────────────────

/** TEXT values: backslash, semicolon, comma and line breaks are escaped. */
const text = (value: string) =>
  value.replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\r?\n/g, '\\n');

/** Parameter values containing , ; or : must be quoted, and may not contain quotes. */
const param = (value: string) => `"${value.replace(/"/g, "'")}"`;

const utf8Length = (codePoint: number) => (codePoint < 0x80 ? 1 : codePoint < 0x800 ? 2 : codePoint < 0x10000 ? 3 : 4);

/**
 * Lines longer than 75 bytes continue on the next line after one space — never inside a
 * letter (ă, ș…) or an escape (\, \n), which simpler readers would break.
 */
function fold(line: string): string {
  const parts: string[] = [];
  let current = '';
  let bytes = 0;
  for (const [char] of line.matchAll(/\\.|[\s\S]/gu)) {
    const size = [...char].reduce((sum, c) => sum + utf8Length(c.codePointAt(0) ?? 0), 0);
    // Continuation lines start with a space, which counts towards their 75 bytes.
    if (bytes + size > 75) {
      parts.push(current);
      current = ' ';
      bytes = 1;
    }
    current += char;
    bytes += size;
  }
  parts.push(current);
  return parts.join('\r\n');
}

/** Lowercase ASCII slug: "Ioana & Alexandru" → "ioana-alexandru". */
const slug = (value: string) =>
  value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/**
 * The event as an .ics file. Times are in UTC, so every phone shows them in its own time
 * zone. The UID never changes: adding the event again updates it instead of duplicating it.
 * Two reminders: the day before and two hours before the ceremony.
 */
export function calendarIcs({ siteUrl, now = new Date() }: { siteUrl?: string; now?: Date } = {}): string {
  const { coordinates } = wedding.ceremony.maps;
  const reminder = (trigger: string) => [
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${text(title)}`,
    `TRIGGER:${trigger}`,
    'END:VALARM',
  ];

  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    `PRODID:-//${slug(names.join(' '))}//invitatie-nunta//${wedding.locale.split('-')[0].toUpperCase()}`,
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:nunta-${wedding.date}-${slug(names.join(' '))}@invitatie`,
    `DTSTAMP:${utcStamp(now)}`,
    `DTSTART:${utcStamp(start)}`,
    `DTEND:${utcStamp(end)}`,
    `SUMMARY:${text(title)}`,
    `LOCATION:${text(location)}`,
    ...(coordinates
      ? [
          `GEO:${coordinates.lat};${coordinates.lng}`,
          // Apple Calendar: shows the church on a map and can warn when it is time to leave.
          `X-APPLE-STRUCTURED-LOCATION;VALUE=URI;X-ADDRESS=${param(wedding.ceremony.address.join(', '))};` +
            `X-APPLE-RADIUS=100;X-TITLE=${param(wedding.ceremony.name)}:geo:${coordinates.lat},${coordinates.lng}`,
        ]
      : []),
    `DESCRIPTION:${text(notes(siteUrl))}`,
    ...(siteUrl ? [`URL:${siteUrl}`] : []),
    'STATUS:CONFIRMED',
    'TRANSP:OPAQUE',
    ...reminder('-P1D'),
    ...reminder('-PT2H'),
    'END:VEVENT',
    'END:VCALENDAR',
  ];
  return `${lines.map(fold).join('\r\n')}\r\n`;
}
