import { wedding, type Venue } from '../config/wedding.config';

/** Names in display order, e.g. ["Elena", "Andrei"]. */
export const coupleNames: [string, string] =
  wedding.couple.order === 'bride-first'
    ? [wedding.couple.bride.firstName, wedding.couple.groom.firstName]
    : [wedding.couple.groom.firstName, wedding.couple.bride.firstName];

export const coupleInitials: [string, string] = [
  coupleNames[0].charAt(0).toUpperCase(),
  coupleNames[1].charAt(0).toUpperCase(),
];

export const coupleTitle = `${coupleNames[0]} ${wedding.labels.and} ${coupleNames[1]}`;

/** Calendar date at local noon UTC — formatting with timeZone "UTC" never shifts the day. */
const calendarDate = new Date(`${wedding.date}T12:00:00Z`);

const format = (options: Intl.DateTimeFormatOptions) =>
  new Intl.DateTimeFormat(wedding.locale, { timeZone: 'UTC', ...options }).format(calendarDate);

export const weddingDate = {
  iso: wedding.date,
  weekday: format({ weekday: 'long' }),
  day: format({ day: 'numeric' }),
  month: format({ month: 'long' }),
  year: format({ year: 'numeric' }),
  /** e.g. "Saturday, 12 June 2027" */
  long: format({ weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }),
  /** e.g. "12 · 06 · 2027" */
  numeric: wedding.date.split('-').reverse().join(' · '),
};

/** Exact instant the ceremony starts — the countdown target. */
export const ceremonyStart = new Date(`${wedding.date}T${wedding.ceremony.time}:00${wedding.utcOffset}`);

/** ISO datetime with offset for <time dateTime>. */
export const venueDateTime = (venue: Venue) => `${wedding.date}T${venue.time}${wedding.utcOffset}`;

/** Personal greeting from the link, e.g. …/?to=Maria%20%26%20Ion */
export function guestGreeting(search: string = window.location.search): string {
  const raw = new URLSearchParams(search).get('to')?.trim();
  if (!raw) return wedding.messages.envelopeIntro;
  const name = raw.replace(/\s+/g, ' ').slice(0, 60);
  return wedding.messages.envelopeGreeting.replace('{name}', name);
}
