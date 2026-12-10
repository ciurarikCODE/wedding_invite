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
 *  ⚠ STILL TO CONFIRM before sending (each one is marked TODO below):
 *    • couple first names
 *    • ceremony: the church's official name and its map pin
 *    • reception: street address and map pin
 *    • the church photograph — photos/church/church.jpg is an Unsplash stand-in,
 *      and its `alt` text describes that stand-in, not the real church
 *    • countdownTime: the countdown currently ends at 07:00, not at the ceremony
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
  /**
   * Local time on the wedding day ("HH:mm") when the countdown reaches zero.
   * If omitted, the countdown runs to the start of the ceremony.
   */
  countdownTime?: string;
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
    /** Replaces the countdown once it reaches zero. */
    countdownDone: string;
    /** Shown only if the browser has JavaScript disabled. */
    noScript: string;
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
    openInMaps: string;
    opensInNewTab: string;
  };
}

// ── Configuration ────────────────────────────────────────────────────────────

export const wedding: WeddingConfig = {
  locale: 'ro-RO',

  couple: {
    bride: { firstName: 'Ioana' }, // TODO: real name
    groom: { firstName: 'Alexandru' }, // TODO: real name
    order: 'bride-first',
  },

  date: '2027-07-25',
  utcOffset: '+03:00', // Romania, summer time (EEST)
  // The countdown reaches zero at 07:00 on the wedding day. TODO: confirm — delete this
  // line to count down to the start of the religious ceremony (ceremony.time) instead.
  countdownTime: '07:00',

  ceremony: {
    title: 'Cununia religioasă',
    name: 'Biserica Tăierea Capului Sfântului Ioan Botezătorul din Vaslui', // TODO: real church
    time: '15:00',
    address: ['Strada Ștefan cel Mare 58', 'Vaslui, România'],
    maps: {
      // TODO: exact coordinates of the church. On OpenStreetMap this pin falls on the public
      // finance office building on Ștefan cel Mare street; OSM places the church ~140 m
      // north-east (46.63359, 27.73133). Re-copy the pin from Google Maps to be sure.
      coordinates: { lat: 46.63257083770557, lng: 27.73025655624618 },
    },
    image: {
      // TODO: placeholder photo (Unsplash) — replace photos/church/church.jpg and update `alt`.
      src: 'church/church',
      alt: 'Razele soarelui pătrund prin ferestrele arcuite ale bisericii, peste un candelabru auriu',
      position: '50% 38%',
    },
    details: ['Vă rugăm să ajungeți cu 15 minute mai devreme.'],
  },

  reception: {
    title: 'Restaurant "La Livadă"',
    name: "Grand'Or Ballroom",
    time: '19:00',
    address: ['DN24 Nr. 743', 'Muntenii de Jos, Vaslui'], // TODO: real address
    maps: {
      coordinates: { lat: 46.62146760110247, lng: 27.75283047188964 }, // TODO: confirm the pin is on the restaurant
    },
    image: {
      src: 'restaurant/restaurant',
      alt: 'Salonul restaurantului: un candelabru mare de cristal sub tavanul drapat și mese rotunde cu flori albe și lumânări',
      position: '50% 30%',
    },
    details: ['Locația dispune de parcare gratuită.'],
  },

  images: {
    hero: {
      src: 'couple/hero',
      alt: 'Mirii se plimbă braț la braț pe o pajiște însorită, zâmbindu-și unul altuia',
      position: '50% 40%',
    },
    together: {
      src: 'couple/together',
      alt: 'Mirii, față în față, în fața unor draperii albe, cu buchetul de mireasă',
      position: '50% 30%',
    },
    closing: {
      src: 'couple/embrace',
      alt: 'Mirele o sărută pe frunte pe mireasă, care închide ochii',
      position: '50% 32%',
    },
    bride: {
      src: 'couple/bride',
      alt: 'Mireasa, zâmbind, cu o umbreluță albă și buchetul în mână',
      position: '50% 32%',
    },
    groom: {
      src: 'couple/groom',
      alt: 'Mirele, într-un costum de culoarea nisipului, privind în depărtare',
      position: '55% 30%',
    },
  },

  messages: {
    envelopeIntro: 'Ați primit o invitație specială',
    envelopeGreeting: '{name}, ați primit o invitație specială',
    heroEyebrow: 'Ne căsătorim',
    introduction: 'Două inimi, o singură poveste și o zi minunată pe care să o sărbătorim împreună.',
    dateEyebrow: 'Rezervați data',
    dateMessage:
      'După toate capitolele pe care le-am scris împreună, acesta este cel pe care l-am așteptat cel mai mult — și nu ar fi complet fără voi.',
    ceremonyInterlude: 'Mai întâi, ne spunem „Da”',
    receptionInterlude: 'Apoi, sărbătorim împreună',
    closing: 'Ne-ar bucura nespus să sărbătorim această zi specială alături de voi.',
    signOff: 'Cu drag',
    countdownDone: 'Astăzi este ziua cea mare',
    noScript: 'Vă rugăm să activați JavaScript pentru a deschide invitația.',
  },

  labels: {
    openInvitation: 'Deschide invitația',
    openInvitationHint: 'Atinge sigiliul',
    skipAnimation: 'Sari peste animație',
    scroll: 'Derulează',
    and: '&',
    days: 'Zile',
    hours: 'Ore',
    minutes: 'Minute',
    seconds: 'Secunde',
    openInMaps: 'Deschide în Google Maps',
    opensInNewTab: 'se deschide în Google Maps',
  },
};
