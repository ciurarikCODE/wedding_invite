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
 *    • analytics: the statistics sheet's address (optional — empty means no statistics)
 */

// ── Types ────────────────────────────────────────────────────────────────────

export interface ImageRef {
  /** "<folder>/<name>" inside public/images, without width/extension. */
  src: string;
  /** Describe the photo for screen readers. */
  alt: string;
  /** CSS object-position — keeps faces / subject in frame when cropped. */
  position?: string;
  /**
   * Frame the photograph closer, e.g. 1.2 = 20% closer (the edges are cut), towards `position`.
   * The original file stays as it is.
   */
  zoom?: number;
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
  /** Guests are asked to confirm by this day ("YYYY-MM-DD"); see `messages.rsvp`. */
  rsvpBy: string;
  /**
   * The "add to calendar" button at the end of the invitation. The event starts with the
   * religious ceremony (`ceremony.time`); its location is the church, and its notes list both
   * venues with their times, addresses and map links, plus the reply-by line.
   */
  calendar: {
    /** Event name in the guest's calendar — "{couple}" is replaced, e.g. "Nunta Ioana & Alexandru". */
    title: string;
    /** Local end time ("HH:mm"); a time earlier than the ceremony means the next morning. */
    endTime: string;
  };
  /**
   * Background music. It starts with the tap that opens the invitation (browsers allow sound
   * only after a tap), loops softly, pauses while the guest is in another app, and the small
   * round button in the top corner turns it off and on. Delete the block for no music.
   */
  music?: {
    /** The file inside public/, e.g. "audio/song.mp3" (MP3 plays everywhere; see README for preparing one). */
    src: string;
    /** Shown in the phone's media controls (notification / lock screen). */
    title: string;
    artist: string;
  };
  /**
   * Visit statistics in your own Google Sheet: how many people opened the link and the
   * invitation, how far they scrolled, which buttons they tapped. Leave `endpoint` empty for no
   * statistics. Setup: README → Statistics (the sheet's script is stats/statistici.gs).
   */
  analytics: {
    /** The sheet script's "Web app" URL (Apps Script → Deploy), ending in /exec. */
    endpoint: string;
  };
  ceremony: Venue;
  reception: Venue;
  /**
   * Parents and godparents (nași), named on the second page, just before the church.
   * One line per couple, written exactly as it should appear ("&" is set in gold).
   */
  family: {
    parents: string[];
    godparents: string[];
  };
  /**
   * Photographs of the couple appear only at the very beginning (inside the
   * ribbon-tied invitation, then the first page) and at the very end.
   */
  images: {
    /** Main photograph — revealed inside the invitation, then the first page. */
    hero: ImageRef;
    /** Closing photograph. */
    closing: ImageRef;
    /**
     * Describes the link-preview picture (public/og-image.jpg — the ribbon-tied envelope,
     * made by `npm run images`) shown when the link is shared.
     */
    linkPreviewAlt: string;
  };
  messages: {
    /** Greeting above the ribbon-tied invitation. */
    envelopeIntro: string;
    /** Used when the link contains ?to=Name — "{name}" is replaced. */
    envelopeGreeting: string;
    heroEyebrow: string;
    /** Opening line of the second section. */
    introduction: string;
    /**
     * Second section: the blessing of the parents and the godparents, leading to the
     * church. Their names (`family`) are written under `parents` and `godparents`; `vow`
     * follows them, just before the church.
     */
    blessing: {
      parents: string;
      godparents: string;
      vow: string;
    };
    receptionInterlude: string;
    closing: string;
    signOff: string;
    /** The last line of the invitation — "{date}" is replaced by `rsvpBy`, e.g. "1 iulie 2027". */
    rsvp: string;
    /** Replaces the countdown once it reaches zero. */
    countdownDone: string;
    /**
     * Shown under the calendar button inside apps' built-in browsers (Messenger, Instagram,
     * Facebook…), which cannot add events to the phone's calendar. "{browser}" becomes Safari
     * on iPhone, Chrome elsewhere. `linkCopied` is put in front when the link was copied.
     */
    calendarInApp: string;
    linkCopied: string;
    /**
     * Samsung phones: the calendar button downloads the event as a file, which then opens in
     * Samsung Calendar. Shown under the button after the tap — "{file}" is the file's name.
     */
    calendarDownloaded: string;
    /** Shown only if the browser has JavaScript disabled. */
    noScript: string;
  };
  labels: {
    openInvitation: string;
    openInvitationHint: string;
    /** Screen-reader name of the animated scroll indicator (not shown on screen). */
    scroll: string;
    /** The music button: its name for screen readers, and its tooltip on computers (off / on). */
    music: string;
    musicTurnOff: string;
    musicTurnOn: string;
    /** Next to the swipe gesture shown on the first page until the guest first scrolls. */
    swipe: string;
    and: string;
    days: string;
    hours: string;
    minutes: string;
    seconds: string;
    openInMaps: string;
    opensInNewTab: string;
    addToCalendar: string;
    /** Screen readers only: where the calendar button leads on Android and computers. */
    opensGoogleCalendar: string;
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

  rsvpBy: '2027-07-01',

  calendar: {
    title: 'Nunta {couple}',
    // The couple's choice: the event stays on 25 July only — from the ceremony (15:00) to 23:59.
    endTime: '23:59',
  },

  music: {
    // Alex Warren — "Ordinary": the couple's choice, from their own copy (a commercial
    // recording, not free to share — see README → Background music). Prepared quiet (−30 LUFS).
    src: 'audio/alex-warren-ordinary.mp3',
    title: 'Ordinary',
    artist: 'Alex Warren',
  },

  analytics: {
    // TODO: paste the statistics sheet's Web app URL here (README → Statistics). Empty = off.
    endpoint: 'https://script.google.com/macros/u/1/s/AKfycbxUCG0BgZwQtOVFK4JECC-iTm8epv_bC9NTRbntGMakcR6tBFhzq0LAAi7euDX7Gb8a_w/exec',
  },

  ceremony: {
    title: 'Cununia religioasă',
    name: 'Biserica Tăierea Capului Sfântului Ioan Botezătorul din Vaslui', // TODO: real church
    time: '15:00',
    address: ['Strada Ștefan cel Mare 58', 'Vaslui, România'],
    maps: {
      // TODO: exact coordinates of the church. On OpenStreetMap this pin falls on the public
      // finance office building on Ștefan cel Mare street; OSM places the church ~140 m
      // north-east (46.63359, 27.73133). Re-copy the pin from Google Maps to be sure.
      coordinates: { lat: 46.633626, lng: 27.731357 },
    },
    image: {
      // TODO: placeholder photo (Unsplash) — replace photos/church/church.jpg and update `alt`.
      src: 'church/church',
      alt: 'Razele soarelui pătrund prin ferestrele arcuite ale bisericii, peste un candelabru auriu',
      position: '50% 38%',
    },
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
  },

  family: {
    parents: ['Maria & Liviu Carare', 'Florentina & Petronel Ciuraru'],
    godparents: ['Georgiana & Alexandru Moșneagu'],
  },

  images: {
    hero: {
      src: 'couple/hero',
      alt: 'Mirii, față în față, își ating vârfurile nasurilor și zâmbesc; mireasa ține un buchet de flori albe',
      // x: the couple's faces; y: keep the top of the photograph (little headroom above them).
      position: '44% 0%',
    },
    closing: {
      src: 'couple/embrace',
      alt: 'Mirii pășesc pe iarbă, în lumina soarelui, privindu-se zâmbitori; el o ține de mijloc, ea ține un buchet de flori albe',
      // The couple stands in the lower half: keep their feet in the arch, trim a little sky.
      position: '50% 62%',
      // The couple's request: about 15–20% closer.
      zoom: 1.3,
    },
    linkPreviewAlt: 'Un plic alb, legat cu o fundă din satin de culoarea șampaniei',
  },

  messages: {
    envelopeIntro: 'Ați primit o invitație specială',
    envelopeGreeting: '{name}, ați primit o invitație specială',
    heroEyebrow: 'Ne căsătorim',
    introduction: 'Două inimi, o singură poveste și o zi minunată pe care să o sărbătorim împreună.',
    blessing: {
      parents: 'Cu binecuvântarea părinților noștri',
      godparents: 'și alături de nașii noștri',
      vow: 'Ne vom uni sufletele în Casa Domnului.',
    },
    receptionInterlude: 'Apoi, sărbătorim împreună',
    closing: 'Ne-ar bucura nespus să sărbătorim această zi specială alături de voi.',
    signOff: 'Cu drag',
    rsvp: 'Așteptăm confirmarea prezenței până pe {date}.',
    countdownDone: 'Astăzi este ziua cea mare',
    calendarInApp: 'Deschideți invitația în {browser} și apăsați din nou butonul.',
    linkCopied: 'Linkul invitației a fost copiat.',
    calendarDownloaded: 'Atingeți „Deschide” pe fișierul descărcat ({file}) și salvați evenimentul în calendar.',
    noScript: 'Vă rugăm să activați JavaScript pentru a deschide invitația.',
  },

  labels: {
    openInvitation: 'Deschide invitația',
    openInvitationHint: 'Atinge panglica',
    scroll: 'Derulează',
    music: 'Muzică',
    musicTurnOff: 'Oprește muzica',
    musicTurnOn: 'Pornește muzica',
    swipe: 'Glisează în jos',
    and: '&',
    days: 'Zile',
    hours: 'Ore',
    minutes: 'Minute',
    seconds: 'Secunde',
    openInMaps: 'Deschide în Google Maps',
    opensInNewTab: 'se deschide în Google Maps',
    addToCalendar: 'Adaugă în calendar acest eveniment',
    opensGoogleCalendar: 'se deschide în Google Calendar',
  },
};
