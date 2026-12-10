/**
 * ─────────────────────────────────────────────────────────────────────────────
 *  WEDDING CONFIGURATION — the single place to edit every wedding detail.
 * ─────────────────────────────────────────────────────────────────────────────
 *
 *  • Names, date, times, venues, addresses, map links, messages and every
 *    piece of on-screen text live here. Components never hard-code them.
 *  • Images are referenced as "<folder>/<name>" — the file photos/<folder>/<name>.jpg
 *    processed by `npm run images` (see README).
 *  • To translate the invitation (e.g. to Romanian), change `locale` to "ro-RO"
 *    and translate the strings in `messages` and `labels`.
 *
 *  ⚠ PLACEHOLDERS — replace before sending:
 *    names, date, times, both venues (name, address, coordinates),
 *    and the church/restaurant photos (currently Unsplash stand-ins).
 */

// ── Types ────────────────────────────────────────────────────────────────────

export interface ImageRef {
  /** "<folder>/<name>" inside public/images, without width/extension. */
  src: string;
  /** Describe the photo for screen readers. */
  alt: string;
  /** CSS object-position — keeps faces / subject in frame when cropped. */
  position?: string;
}

export interface MapsLocation {
  /** Exact coordinates — most precise pin. Copy them from Google Maps (right-click → coordinates). */
  coordinates?: { lat: number; lng: number };
  /** Optional Google Place ID — shows the venue's own listing (name, photos, reviews). */
  placeId?: string;
  /** Optional explicit Google Maps link (e.g. a shared maps.app.goo.gl link). Overrides everything else. */
  url?: string;
}

export interface Venue {
  /** Section eyebrow, e.g. "Religious Ceremony". */
  title: string;
  name: string;
  /** Local time, 24h "HH:mm". */
  time: string;
  /** Address lines as they should be printed. */
  address: string[];
  maps: MapsLocation;
  image: ImageRef;
  /** Optional short line under the address (dress code, parking, entrance…). */
  details?: string[];
}

export interface WeddingConfig {
  /** BCP-47 locale used to format dates, e.g. "en-GB", "ro-RO". */
  locale: string;
  couple: {
    bride: { firstName: string };
    groom: { firstName: string };
    /** Which name is written first. */
    order: 'bride-first' | 'groom-first';
  };
  /** Wedding day, "YYYY-MM-DD". */
  date: string;
  /**
   * UTC offset of the wedding location ON the wedding day ("+03:00" = Romania in summer,
   * "+02:00" = Romania in winter / Central Europe in summer). Makes the countdown exact for
   * guests in any time zone.
   */
  utcOffset: string;
  ceremony: Venue;
  reception: Venue;
  images: {
    /** Main photograph — appears on the invitation card and as the introduction. */
    hero: ImageRef;
    /** Arched photograph in the date section. */
    together: ImageRef;
    /** Closing photograph. */
    closing: ImageRef;
    /** Optional individual portraits for the "two hearts" composition. */
    bride?: ImageRef;
    groom?: ImageRef;
  };
  messages: {
    envelopeIntro: string;
    /** Used when the link contains ?to=Name — "{name}" is replaced. */
    envelopeGreeting: string;
    heroEyebrow: string;
    introduction: string;
    dateEyebrow: string;
    dateMessage: string;
    ceremonyInterlude: string;
    receptionInterlude: string;
    closing: string;
    signOff: string;
    countdownDone: string;
  };
  labels: {
    openInvitation: string;
    openInvitationHint: string;
    skipAnimation: string;
    scroll: string;
    and: string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
    timeLabel: string;
    openInMaps: string;
    opensInNewTab: string;
  };
}

// ── Configuration ────────────────────────────────────────────────────────────

export const wedding: WeddingConfig = {
  locale: 'en-GB',

  couple: {
    bride: { firstName: 'Ioana' }, // TODO: real name
    groom: { firstName: 'Alexandru' }, // TODO: real name
    order: 'bride-first',
  },

  date: '2027-07-25', // TODO: real date (a Saturday in this example)
  utcOffset: '+02:00',

  ceremony: {
    title: 'Religious Ceremony',
    name: 'Biserica Tăierea Capului Sfântului Ioan Botezătorul din Vaslui', // TODO: real church
    time: '15:00',
    address: ['Strada Ștefan cel Mare 58', 'Vaslui, Romania'], // TODO: real address
    maps: {
      coordinates: { lat: 46.63257083770557, lng: 27.73025655624618 }, // TODO: exact coordinates of the church
    },
    image: {
      src: 'church/church',
      alt: 'Sunlight streaming through the arched windows of the church onto a golden chandelier',
      position: '50% 38%',
    },
    details: ['Please arrive fifteen minutes early.'],
  },

  reception: {
    title: 'Restaurant',
    name: ' Grand'Or Ballroom', // TODO: real restaurant
    time: '19:00',
    address: ['DN24 Nr. 743', 'Muntenii de Jos, Vaslui'], // TODO: real address
    maps: {
      coordinates: { lat: 46.62146760110247, lng: 27.75283047188964 }, // TODO: exact coordinates of the restaurant 46.62146760110247, 27.75283047188964
    },
    image: {
      src: 'restaurant/restaurant',
      alt: 'A candlelit reception table with white calla lilies beneath stone arches',
      position: '50% 55%',
    },
    details: ['Complimentary parking is available on site.'],
  },

  images: {
    hero: {
      src: 'couple/hero',
      alt: 'The bride and groom walking arm in arm across a sunlit lawn, smiling at each other',
      position: '50% 40%',
    },
    together: {
      src: 'couple/together',
      alt: 'The couple facing each other in front of white draped fabric, holding a bouquet',
      position: '50% 30%',
    },
    closing: {
      src: 'couple/embrace',
      alt: 'The groom kissing the bride on her forehead as she closes her eyes',
      position: '50% 32%',
    },
    bride: {
      src: 'couple/bride',
      alt: 'The bride holding a white parasol and her bouquet, smiling',
      position: '50% 32%',
    },
    groom: {
      src: 'couple/groom',
      alt: 'The groom in a sand-coloured suit, looking into the distance',
      position: '55% 30%',
    },
  },

  messages: {
    envelopeIntro: 'You have received a special invitation',
    envelopeGreeting: 'Dear {name}, you have received a special invitation',
    heroEyebrow: 'We are getting married',
    introduction: 'Two hearts, one story, one beautiful day to celebrate together.',
    dateEyebrow: 'Save the date',
    dateMessage:
      'After every chapter we have written together, this is the one we have been waiting for — and it would not be complete without you.',
    ceremonyInterlude: 'First, we say yes',
    receptionInterlude: 'Then, we celebrate',
    closing: 'We would be truly happy to celebrate this special day together with you.',
    signOff: 'With love',
    countdownDone: 'Today is the day',
  },

  labels: {
    openInvitation: 'Open invitation',
    openInvitationHint: 'Tap the seal',
    skipAnimation: 'Skip animation',
    scroll: 'Scroll',
    and: '&',
    days: 'Days',
    hours: 'Hours',
    minutes: 'Minutes',
    seconds: 'Seconds',
    timeLabel: 'at',
    openInMaps: 'Open in Google Maps',
    opensInNewTab: 'opens Google Maps',
  },
};
