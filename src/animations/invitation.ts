/**
 * Ribbon-tied invitation — choreography (GSAP).
 *
 * The aim is a real invitation being undone by hand, filmed in still, warm light:
 * the paper never moves on its own, the ribbon stays one continuous piece of satin,
 * and the photograph is discovered inside the card rather than thrown at the screen.
 *
 * FILM (the default): the opening scene is a short film — an ivory envelope tied with
 * champagne satin, on a cream table, filmed almost from above. The tap plays it once (see
 * RibbonInvitation / film.ts); the film itself unties the bow and opens the envelope:
 *     0.0   film       the bow comes undone, the ribbon slides away, the flap opens  ~7.9 s
 *     ~5.6  inside     the flap starts to lift off the envelope's V-shaped mouth: the
 *                      couple's photograph is in the envelope, seen through the V only,
 *                      uncovered by the rising flap, in its shade, then in the light —
 *                      following the envelope frame by frame (envelopeTrack.ts)     ~2.3 s
 *     ~7.9  out        it slides out over the opening, onto the open flap (the film
 *                      plays on beneath: the envelope barely moves any more)          2.0 s
 *    ~10.0  lift       it rises from the table, turns towards the visitor and grows —
 *                      its proportions and framing unchanged — until it fills the
 *                      screen, exactly as the first page's photograph; meanwhile the
 *                      table gives way to the paper behind it                         2.0 s
 *    ~12.0  hand-over  the print gives way to the page's photograph (the same image,
 *                      size and crop: nothing changes on screen), which stays as the
 *                      first page's background; its lower part gives way to the paper
 *                      as the names, the date and the countdown appear over it      ~1.4 s
 *
 * CARD (fallback when the film cannot load or play): the whole opening is drawn —
 *
 *   entrance  the invitation appears (opacity, a touch of scale)              0.8 s
 *   idle      nothing moves — the card simply lies there, waiting for a tap
 *   opening   one master timeline, started by the first tap / click (times vary a
 *             little with the screen, because the ribbon falls out of the picture):
 *     0.0   untie      the knot relaxes; the right loop is drawn back into it while its
 *                      tail grows longer, then the left one; the knot loosens to a twist
 *                      and the ends ease apart; the ribbon slides down and falls away
 *     ~2.0  unfold     once the ribbon is clear of the card, the two halves open like a
 *                      book; their shadow withdraws from the photograph inside      1.5 s
 *     ~3.5  reveal     the photograph comes fully into the light, then rests       ~1.1 s
 *     ~4.6  hand-over  the card's paper melts into the paper behind it; the printed
 *                      photograph's edges soften as it dissolves into the first page's
 *                      own, full-screen photograph (1.03 → 1); the names follow
 *                                                                                   2.2 s
 *
 * The paper background is never animated (the film's table only fades away from it).
 * Only transforms and opacity are tweened — plus the photograph's size as it leaves the
 * envelope (see invitation.css, `.env-print`) and the scrollbar gutter's colour.
 * The visitor can skip at any time.
 */
import { gsap } from './gsap';

const PART_NAMES = [
  'backdrop',
  'greeting',
  'cta',
  'ground',
  'card',
  'flapLeft',
  'flapRight',
  'shadeLeftFront',
  'shadeLeftBack',
  'shadeRightFront',
  'shadeRightBack',
  'insideShade',
  'insidePaper',
  'photo',
  'caption',
  'ribbon',
  'bandLeft',
  'bandRight',
  'sprig',
  'tailLeft',
  'tailRight',
  'loopLeft',
  'loopRight',
  'knot',
  'skip',
] as const;

/** The photograph in the film's envelope (only while the scene opens with the film). */
const ENVELOPE_PART_NAMES = ['filmEnd', 'flight', 'track', 'print'] as const;

type PartName = (typeof PART_NAMES)[number];
export type EnvelopeParts = Record<(typeof ENVELOPE_PART_NAMES)[number], HTMLElement>;
export type InvitationParts = Record<PartName, HTMLElement> & {
  scene: HTMLElement;
  /** The opening film's frame — only while the scene opens with the film. */
  film: HTMLElement | null;
  /** The film's last frame and the photograph inside the envelope — with the film only. */
  envelope: EnvelopeParts | null;
};

function collect<N extends string>(scene: HTMLElement, names: readonly N[]) {
  const parts = {} as Record<N, HTMLElement>;
  for (const name of names) {
    const el = scene.querySelector<HTMLElement>(`[data-inv="${name}"]`);
    if (!el) throw new Error(`Invitation part "${name}" is missing`);
    parts[name] = el;
  }
  return parts;
}

/** Collects every `[data-inv="…"]` element of the scene. */
export function getInvitationParts(scene: HTMLElement): InvitationParts {
  const film = scene.querySelector<HTMLElement>('[data-inv="film"]');
  return {
    ...collect(scene, PART_NAMES),
    scene,
    film,
    envelope: film ? collect(scene, ENVELOPE_PART_NAMES) : null,
  };
}

/**
 * Screens with a classic scrollbar keep its gutter while the page is held still for the
 * opening (so nothing shifts when it is released). The scene cannot paint there: the
 * gutter shows only the page's background colour. So while the film's table is on
 * screen, that colour is the table's (the middle tone of the scene's right edge), and it
 * fades with the table. It is set on <html> as its background colour, which nothing
 * inherits — a custom property there would restyle the whole page on every frame.
 */
const pageRoot = () => document.documentElement;
const TABLE_EDGE = '#beb7a3';
/** The page's own background colour (index.html). */
const PAGE_BACKGROUND = '#efe7d9';

/** Fades the table's colour out of the scrollbar gutter, with the table (duration 0: at once). */
export function fadeTableGutter(vars: gsap.TweenVars) {
  return gsap.to(pageRoot(), { backgroundColor: PAGE_BACKGROUND, ...vars });
}

/**
 * With the film, the photograph waits for its turn over it at this opacity — invisible
 * (half of one colour level), but not 0: at 0 the browser would not paint it at all, and
 * painting it for the first time stalls the screen for ~150 ms just as it is needed. It is
 * painted whole while it waits; it is only tucked into the envelope (clipped) when its
 * turn comes.
 */
const UNSEEN = 0.002;

/** Resting pose of the bow and the card. With the film, the photograph waits, unseen. */
export function setupInvitation(p: InvitationParts) {
  if (p.envelope) {
    gsap.set(p.envelope.flight, { opacity: UNSEEN });
    gsap.set(pageRoot(), { backgroundColor: TABLE_EDGE });
  }
  gsap.set([p.flapLeft, p.flapRight], { rotationY: 0 });
  gsap.set(p.loopLeft, { rotation: 5 });
  gsap.set(p.loopRight, { rotation: -5 });
  gsap.set(p.tailLeft, { rotation: 17 });
  gsap.set(p.tailRight, { rotation: -14 });
  gsap.set(p.sprig, { rotation: -4 });
}

/** The invitation appears — opacity and a touch of scale, no bounce. The paper behind it is already there. */
export function entrance(p: InvitationParts) {
  return gsap
    .timeline({ delay: 0.1, defaults: { ease: 'power2.out' } })
    .from(p.card, { opacity: 0, scale: 0.97, y: 10, duration: 0.8 }, 0)
    .from(p.ground, { opacity: 0, duration: 0.8 }, 0.1)
    .from(p.greeting, { opacity: 0, y: 10, duration: 1 }, 0.2)
    .from(p.cta, { opacity: 0, y: 8, duration: 0.9 }, 0.5);
}

/** Film: its first frame appears (the poster, then the video itself) — opacity only. */
export function filmEntrance(p: InvitationParts, film: HTMLElement) {
  return gsap
    .timeline({ delay: 0.1, defaults: { ease: 'power2.out' } })
    .from(film, { opacity: 0, duration: 0.8, ease: 'power1.out' }, 0)
    .from(p.greeting, { opacity: 0, y: 10, duration: 1 }, 0.25)
    .from(p.cta, { opacity: 0, y: 8, duration: 0.9 }, 0.55);
}

/** The film could not be used after all: the drawn invitation, ribbon and all, appears instead. */
export function cardFallbackEntrance(p: InvitationParts) {
  return gsap
    .timeline({ defaults: { ease: 'power2.out' } })
    .fromTo(p.card, { opacity: 0, scale: 0.97 }, { opacity: 1, scale: 1, duration: 0.8 }, 0)
    .fromTo(p.ground, { opacity: 0 }, { opacity: 1, duration: 0.8 }, 0.1);
}

/** The words around the invitation withdraw quietly; the card itself stays exactly where it is. */
export function settle(p: InvitationParts) {
  return gsap
    .timeline({ defaults: { duration: 0.6, ease: 'power1.out' } })
    .to(p.greeting, { opacity: 0, y: -8 }, 0)
    .to(p.cta, { opacity: 0, y: 8 }, 0);
}

/** Where the falling ribbon goes, and when it is clear of the card. Measured once, at the tap. */
function measureFall(p: InvitationParts) {
  const card = p.card.getBoundingClientRect();
  const knot = p.knot.getBoundingClientRect();
  const knotY = knot.top + knot.height / 2;
  // Far enough to leave the screen (tails included) …
  const distance = Math.max(window.innerHeight - knot.top + card.width * 0.1, card.height * 0.8);
  // … and, with a gravity ease (y ∝ t²), the moment the band has slipped past the card's lower edge.
  const clear = Math.min(1, Math.sqrt((card.bottom - knotY + knot.height) / distance));
  return { distance, clear };
}

const FALL = 0.95;

/**
 * Stage 2: the bow comes undone — one continuous ribbon throughout. A loop is "drawn
 * back" by shrinking into the knot from its attachment point (it ends up hidden under
 * the knot), while the tail on that side lengthens by the same ribbon.
 * Returns the timeline and the time at which the ribbon is clear of the card.
 */
function untie(p: InvitationParts) {
  const w = p.card.offsetWidth;
  const fall = measureFall(p);
  const tl = gsap.timeline({ defaults: { ease: 'sine.inOut' } });

  // 1. The knot relaxes; the loops lose a little of their spring.
  tl.to(p.knot, { scaleX: 1.06, scaleY: 0.95, rotation: -2, duration: 0.6 }, 0)
    .to(p.loopLeft, { rotation: 2, scale: 0.97, duration: 0.6 }, 0.05)
    .to(p.loopRight, { rotation: -2, scale: 0.97, duration: 0.55 }, 0.1);

  // 2. The right loop slips: it is drawn back into the knot and its tail hangs longer.
  tl.to(p.loopRight, { rotation: 12, scaleX: 0.05, scaleY: 0.3, duration: 0.7, ease: 'power2.inOut' }, 0.3)
    .to(p.tailRight, { scaleY: 1.36, rotation: -9, duration: 0.75, ease: 'power1.inOut' }, 0.38);

  // 3. The left loop follows, just after.
  tl.to(p.loopLeft, { rotation: -12, scaleX: 0.05, scaleY: 0.3, duration: 0.7, ease: 'power2.inOut' }, 0.58)
    .to(p.tailLeft, { scaleY: 1.3, rotation: 11, duration: 0.75, ease: 'power1.inOut' }, 0.66)
    // Both loops are now entirely under the knot.
    .set([p.loopLeft, p.loopRight], { visibility: 'hidden' }, 1.3);

  // 4. The knot loosens to a soft twist and the two ends ease apart.
  tl.to(p.knot, { scaleX: 0.68, scaleY: 0.82, rotation: 3, duration: 0.55 }, 1.02)
    .to(p.bandLeft, { x: -w * 0.022, duration: 0.6, ease: 'power2.out' }, 1.05)
    .to(p.bandRight, { x: w * 0.022, duration: 0.6, ease: 'power2.out' }, 1.1)
    .to(p.tailLeft, { x: -w * 0.026, rotation: 22, duration: 0.55, ease: 'power2.out' }, 1.05)
    .to(p.tailRight, { x: w * 0.026, rotation: -20, duration: 0.55, ease: 'power2.out' }, 1.1)
    .to(p.sprig, { rotation: 2, duration: 0.6 }, 1.05);

  // 5. Nothing holds it any more: it slides down the card, then falls (gravity: power2.in).
  //    One piece; one side slips a little first, the ends trail, the sprig slides out.
  const at = 1.3;
  tl.to(p.ribbon, { y: fall.distance, rotation: 2.5, duration: FALL, ease: 'power2.in' }, at)
    .to(p.tailLeft, { rotation: 12, scaleY: 1.2, duration: FALL - 0.1, ease: 'power1.in' }, at + 0.1)
    .to(p.tailRight, { rotation: -10, scaleY: 1.26, duration: FALL - 0.1, ease: 'power1.in' }, at + 0.1)
    .to(p.bandLeft, { rotation: -1.5, duration: FALL, ease: 'power1.in' }, at)
    .to(p.bandRight, { rotation: 1.5, duration: FALL, ease: 'power1.in' }, at)
    .to(p.sprig, { rotation: 9, x: w * 0.03, duration: FALL - 0.15, ease: 'power1.in' }, at + 0.15);

  // It only fades once it has left the card, while it falls out of the picture.
  const fadeFrom = Math.max(fall.clear, 0.55);
  tl.to(p.ribbon, { opacity: 0, duration: FALL * (1 - fadeFrom), ease: 'power1.in' }, at + FALL * fadeFrom);

  return { tl, clearAt: at + FALL * fall.clear };
}

const UNFOLD = 1.5;

/** Stage 3 (+ 4): the card opens like a book; its shadow withdraws and the photograph comes into the light. */
function unfold(p: InvitationParts) {
  const half = UNFOLD / 2;
  return (
    gsap
      .timeline({ defaults: { ease: 'sine.inOut' } })
      .to(p.flapLeft, { rotationY: -172, duration: UNFOLD }, 0)
      .to(p.flapRight, { rotationY: 172, duration: UNFOLD }, 0.1)
      // Outsides darken a little as they turn away from the light; insides brighten as they land.
      .to(p.shadeLeftFront, { opacity: 0.45, duration: half, ease: 'sine.in' }, 0)
      .to(p.shadeRightFront, { opacity: 0.45, duration: half, ease: 'sine.in' }, 0.1)
      .to(p.shadeLeftBack, { opacity: 0.08, duration: half + 0.1, ease: 'sine.out' }, half)
      .to(p.shadeRightBack, { opacity: 0.08, duration: half + 0.1, ease: 'sine.out' }, half + 0.1)
      // The inside page leaves the halves' shadow a little after they pass: the photograph is discovered.
      .to(p.insideShade, { opacity: 0, duration: 1.7 }, 0.15)
      // The contact shadow widens with the open card.
      .to(p.ground, { scaleX: 1.9, opacity: 0.85, duration: UNFOLD + 0.1 }, 0)
  );
}

/**
 * Stage 5: the invitation gives way to the first page. First the card's paper — the
 * open halves, the margins, the caption, the shadow — melts into the paper behind it,
 * leaving the photograph as if printed there; then that photograph dissolves into the
 * page's own (the same image, filling the screen), which settles with a barely
 * perceptible scale. A slow dissolve, not a zoom. The paper behind the scene is the
 * page's own paper, so removing it changes nothing.
 */
function handOver(p: InvitationParts, photo: HTMLElement | null, onReveal: () => void) {
  const tl = gsap.timeline({ defaults: { ease: 'sine.inOut' } });
  const faces = [...p.flapLeft.children, ...p.flapRight.children];

  tl.to([...faces, p.insidePaper, p.caption, p.ground], { opacity: 0, duration: 1 }, 0)
    .to(p.skip, { opacity: 0, duration: 0.5 }, 0.6)
    .to(p.backdrop, { opacity: 0, duration: 0.9 }, 0.15)
    // The photograph drifts the same way as the page's (forward, by a hair) while its
    // edges melt and it fades — so it blends into the page photograph, never sits on it as a box.
    .to(p.card, { scale: 1.03, duration: 1.6 }, 0.2)
    .fromTo(p.photo, { '--feather': '0%' }, { '--feather': '42%', duration: 0.95 }, 0.35)
    .to(p.photo, { opacity: 0, duration: 0.85 }, 0.5);

  if (photo) {
    // It settles from a hair larger, so its edges never come inside the screen.
    tl.fromTo(
      photo,
      { opacity: 0, scale: 1.03, transformOrigin: '50% 50%' },
      { opacity: 1, scale: 1, duration: 1.5, clearProps: 'transform,transformOrigin' },
      0.7,
    );
  }
  // The names and the countdown start once the photograph is almost entirely there.
  tl.call(onReveal, undefined, 1.8);
  return tl;
}

/** Pause on the open invitation before moving on. */
const HOLD = 0.75;

export interface OpeningCallbacks {
  /** The first page's photograph (full screen): the invitation's photograph becomes it. */
  target: () => HTMLElement | null;
  /** The first page can appear (names, countdown) and becomes interactive. */
  onReveal: () => void;
  /** Everything is done; the scene can be removed. */
  onComplete: () => void;
}

/** CARD: the master timeline — settle → untie → unfold → reveal (rest) → hand-over. Plays once. */
export function openingTimeline(p: InvitationParts, cb: OpeningCallbacks) {
  const tl = gsap.timeline({ onComplete: cb.onComplete });
  const { tl: untying, clearAt } = untie(p);
  // The card opens only once the ribbon has left it; its photograph is fully lit ~1.85 s
  // into the unfold, and rests a moment.
  const openAt = 0.1 + clearAt;
  return tl
    .add(settle(p), 0)
    .add(untying, 0.1)
    .add(unfold(p), openAt)
    .add(handOver(p, cb.target(), cb.onReveal), openAt + 1.85 + HOLD);
}

/** The film's frame in its own units (see invitation.css, "The photograph comes out"). */
const FILM_UNITS = { width: 1280, height: 720 };

/**
 * Where the photograph comes to rest: on the first page's photograph, which fills the
 * screen in a frame of the print's own proportions — its centre, relative to the centre
 * of the film (where the camera looks), and its size, in film units.
 */
function restingPlace(flight: HTMLElement, frame: HTMLElement) {
  const film = flight.getBoundingClientRect();
  const r = frame.getBoundingClientRect();
  const unit = film.width / FILM_UNITS.width;
  return {
    x: (r.left + r.width / 2 - film.left) / unit - FILM_UNITS.width / 2,
    y: (r.top + r.height / 2 - film.top) / unit - FILM_UNITS.height / 2,
    w: r.width / unit,
    h: r.height / unit,
  };
}

/** The envelope's opening, in its own plane (invitation.css), and how far the photograph clears it. */
const OPENING_Y = -179.11;
const CLEAR = 10;
/** The light inside the envelope once the flap is open (multiply: none) — invitation.css. */
const OPEN_LIGHT = '255 255 255';

/**
 * FILM: the flap starts to lift off the envelope's mouth — from now on the couple's
 * photograph is in the envelope, seen through the V only, in the flap's shade. (While the
 * film plays, followEnvelope keeps it on the envelope, uncovered only where the flap has
 * left the mouth, and in its light, frame by frame.)
 * `uncovered`: the flap is still lifting, so the photograph is simply there, at once, as the
 * flap uncovers it; otherwise (the film was only caught up with later) it appears gently.
 */
export function photographInside(env: EnvelopeParts, uncovered: boolean) {
  gsap.set(env.print, { attr: { 'data-clip': 'mouth' } });
  return uncovered
    ? gsap.set(env.flight, { opacity: 1 })
    : gsap.to(env.flight, { opacity: 1, duration: 0.35, ease: 'sine.out' });
}

/**
 * FILM: everything after the film — the photograph comes out of the envelope.
 * The film ends with the envelope lying open and still, the couple's photograph — almost as
 * large as the envelope — in it, seen through its open mouth (the V between its side
 * folds). It slides out over the opening onto the open flap; then it rises from the table,
 * turns towards the visitor and grows until it fills the screen, exactly as the first
 * page's photograph — slowly, along one smooth path, its proportions and framing unchanged.
 * Meanwhile the table gives way to the paper behind it. Last, the print gives way to the
 * page's photograph, identical to it, which stays as the page's background.
 * `filmEnded`: the film reached its still end (otherwise it stopped early, and its last
 * frame is dissolved in first).
 */
export function afterFilmTimeline(
  p: InvitationParts,
  film: HTMLElement,
  env: EnvelopeParts,
  filmEnded: boolean,
  cb: OpeningCallbacks,
) {
  const tl = gsap.timeline({ onComplete: cb.onComplete, defaults: { ease: 'sine.inOut' } });
  const frame = cb.target();

  // 0. The photograph is in the envelope, seen through its mouth since the flap started to
  //    lift off it (photographInside). If the film stopped early, its last frame dissolves
  //    in, and the photograph takes that frame's pose and light. If the flap had not left
  //    the mouth yet, the photograph — only partly uncovered — gives way, and comes back
  //    with the open envelope.
  const at = filmEnded ? 0 : 0.8;
  tl.set(env.print, { attr: { 'data-clip': 'mouth' } }, 0);
  if (filmEnded) tl.to(env.flight, { opacity: 1, duration: 0.35 }, 0);
  else {
    tl.to(env.filmEnd, { opacity: 1, duration: at }, 0)
      .to(env.track, { '--track-x': 0, '--track-y': 0, '--track-s': 1, duration: at }, 0)
      .to(env.print, { '--light-top': OPEN_LIGHT, '--light-bottom': OPEN_LIGHT, duration: at }, 0);
    if (env.print.style.clipPath) {
      tl.to(env.flight, { opacity: UNSEEN, duration: 0.25 }, 0).call(
        () => env.print.style.removeProperty('clip-path'),
        undefined,
        0.25,
      );
    }
    tl.to(env.flight, { opacity: 1, duration: at - 0.3 }, 0.3);
  }

  // 1. It slides out over the opening, onto the open flap, until it is clear of the envelope.
  const OUT_AT = at + 0.1;
  const OUT = 2;
  const height = parseFloat(getComputedStyle(env.print).getPropertyValue('--h'));
  tl.to(env.print, { '--oy': OPENING_Y - CLEAR - height / 2, duration: OUT, ease: 'power1.inOut' }, OUT_AT);

  // 2. Free of the envelope, it rises from the table, turns towards the visitor and grows
  //    until it fills the screen, exactly over the page's photograph — the same picture,
  //    proportions and framing all the way; the room's light leaves it on the way. (The
  //    place is measured as it starts.) The table gives way to the paper around it.
  //    From now on the page's photograph is painted, under the scene (whose paper still
  //    covers the page), so it is ready the moment the print lands on it.
  const LIFT_AT = OUT_AT + OUT + 0.15;
  const LIFT = 2;
  tl.set(env.print, { attr: { 'data-clip': 'free' } }, LIFT_AT);
  if (frame) {
    tl.set(frame, { opacity: 1 }, LIFT_AT);
    let place: ReturnType<typeof restingPlace> | undefined;
    const rest = () => (place ??= restingPlace(env.flight, frame));
    tl.to(
      env.print,
      {
        '--tx': () => rest().x,
        '--ty': () => rest().y,
        '--w': () => rest().w,
        '--h': () => rest().h,
        '--tz': 0,
        '--rx': 0,
        '--ry': 0,
        '--rz': 0,
        '--ox': 0,
        '--oy': 0,
        '--oz': 0,
        '--dim': 0,
        duration: LIFT,
        ease: 'power2.inOut',
      },
      LIFT_AT,
    );
  }
  const LIGHT_AT = LIFT_AT + 0.3;
  const LIGHT = 1.3;
  tl.to(film, { opacity: 0, duration: LIGHT }, LIGHT_AT).add(
    fadeTableGutter({ duration: LIGHT, ease: 'sine.inOut' }),
    LIGHT_AT,
  );

  // 3. Hand-over: the print covers the screen, exactly over the page's photograph — the
  //    same image, size and crop. The skip link has gone just before; the scene's paper
  //    behind the print goes, then the print melts into the page's photograph (so not even
  //    a fraction of a pixel's difference can show): nothing changes on screen. Then the
  //    page appears around the photograph, which stays as its background.
  const LAND = LIFT_AT + LIFT;
  return tl
    .to(p.skip, { opacity: 0, duration: 0.5 }, LAND - 0.7)
    .set(p.backdrop, { opacity: 0 }, LAND)
    .to(env.print, { opacity: 0, duration: frame ? 0.4 : 0.8 }, LAND + 0.05)
    .call(cb.onReveal, undefined, LAND + 0.45);
}
