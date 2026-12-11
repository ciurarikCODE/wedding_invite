/**
 * Ribbon-tied invitation — choreography (GSAP).
 *
 * The aim is a real invitation being undone by hand, filmed in still, warm light:
 * the paper never moves on its own, the ribbon stays one continuous piece of satin,
 * and the photograph is discovered inside the card rather than thrown at the screen.
 *
 * FILM (the default): the opening scene is a short film — an envelope on a dark table,
 * tied with champagne satin. The tap plays it once (see RibbonInvitation / film.ts), and
 * the same envelope then opens, continued in 3D from the film's last frame:
 *     0.0   film       the bow comes undone and the ribbon falls onto the envelope  ~5.0 s
 *     ~5.3  flap       the envelope's flap lifts on its hinge and opens onto the table 1.3 s
 *     ~6.5  print      the couple's photograph slides out of the envelope, onto the
 *                      open flap                                                    1.4 s
 *     ~8.0  lift       it rises from the table, turns towards the visitor and comes
 *                      to rest exactly where the first page's photograph is (as in the
 *                      first version of the invitation); meanwhile the table gives way
 *                      to the ivory paper of the page                               2.1 s
 *    ~10.1  hand-over  the print dissolves into the page's own photograph; the names
 *                      and the countdown follow                                     1.1 s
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
 *                      own photograph (0.97 → 1); the names and the countdown follow
 *                                                                                   2.2 s
 *
 * The paper background is never animated (the film's table only fades away from it).
 * Only transforms and opacity are tweened (and the skip link's colour) — plus, for the
 * photograph lifted out of the envelope, its size and margin (see invitation.css, `.env-print`).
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

/** The envelope that continues the film (only while the scene opens with the film). */
const ENVELOPE_PART_NAMES = [
  'filmEnd',
  'envelope',
  'under',
  'hingeShade',
  'flap',
  'flapShade',
  'flapInsideShade',
  'flight',
  'print',
] as const;

type PartName = (typeof PART_NAMES)[number];
export type EnvelopeParts = Record<(typeof ENVELOPE_PART_NAMES)[number], HTMLElement>;
export type InvitationParts = Record<PartName, HTMLElement> & {
  scene: HTMLElement;
  /** The opening film's frame — only while the scene opens with the film. */
  film: HTMLElement | null;
  /** The film's envelope, in 3D, and the photograph inside it — with the film only. */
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
 * gutter shows only the page's background colour. So while the film's dark table is on
 * screen, that colour is the table's (the middle tone of the scene's right edge), and it
 * fades with the table. It is set on <html> as its background colour, which nothing
 * inherits — a custom property there would restyle the whole page on every frame.
 */
const pageRoot = () => document.documentElement;
const TABLE_EDGE = '#4b3f31';
/** The page's own background colour (index.html). */
const PAGE_BACKGROUND = '#efe7d9';

/** Fades the table's colour out of the scrollbar gutter, with the table (duration 0: at once). */
export function fadeTableGutter(vars: gsap.TweenVars) {
  return gsap.to(pageRoot(), { backgroundColor: PAGE_BACKGROUND, ...vars });
}

/**
 * With the film, the 3D envelope and the photograph wait for their turn over it at this
 * opacity — invisible (half of one colour level), but not 0: at 0 the browser would not
 * paint them at all, and painting them for the first time (textures, photograph) stalls
 * the screen for ~150 ms just as they are needed. The photograph is painted whole while
 * it waits; it is only tucked into the envelope (clipped) when its turn comes.
 */
const UNSEEN = 0.002;

/** Resting pose of the bow and the card. With the film, the envelope and the photograph wait, unseen. */
export function setupInvitation(p: InvitationParts) {
  if (p.envelope) {
    gsap.set([p.envelope.envelope, p.envelope.flight], { opacity: UNSEEN });
    gsap.set(p.envelope.print, { '--hidden': 0 });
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
 * page's own (the same image), which comes in with a barely perceptible scale.
 * A slow dissolve, not a zoom. The paper behind the scene is the page's own paper, so
 * removing it changes nothing.
 */
function handOver(p: InvitationParts, photo: HTMLElement | null, onReveal: () => void) {
  const tl = gsap.timeline({ defaults: { ease: 'sine.inOut' } });
  const faces = [...p.flapLeft.children, ...p.flapRight.children];

  tl.to([...faces, p.insidePaper, p.caption, p.ground], { opacity: 0, duration: 1 }, 0)
    .to(p.backdrop, { opacity: 0, duration: 0.9 }, 0.15)
    // The photograph drifts the same way as the page's (forward, by a hair) while its
    // edges melt and it fades — so it blends into the page photograph, never sits on it as a box.
    .to(p.card, { scale: 1.03, duration: 1.6 }, 0.2)
    .fromTo(p.photo, { '--feather': '0%' }, { '--feather': '42%', duration: 0.95 }, 0.35)
    .to(p.photo, { opacity: 0, duration: 0.85 }, 0.5);

  if (photo) {
    // Grow from the edge that touches the screen, so no gap ever opens there.
    const wide = window.matchMedia('(min-width: 1024px)').matches;
    tl.fromTo(
      photo,
      { opacity: 0, scale: 0.97, transformOrigin: wide ? '100% 0%' : '50% 0%' },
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
  /** The first page's photo frame (it dissolves in during the hand-over). */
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

/** The film's frame in its own units (see invitation.css, "The envelope opens"). */
const FILM_UNITS = { width: 1280, height: 720 };

/**
 * Where the photograph comes to rest: on the first page's photo frame — its centre,
 * relative to the centre of the film (where the camera looks), and its size, in film units.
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

/** How far past the envelope's edge the photograph is drawn out (film units). */
const DRAWN_CLEAR = 12;

/**
 * FILM: everything after the film — the same envelope opens, and the photograph comes out.
 * The film ends on a still frame; the 3D envelope (invitation.css) is that frame, so it
 * takes the film's place unseen. Its flap lifts on its hinge and opens onto the table;
 * the couple's photograph slides out of the envelope, over the open flap; then it rises
 * from the table, turns towards the visitor and comes to rest exactly on the first page's
 * photograph, as in the first version of the invitation — slowly, along one smooth path.
 * Meanwhile the table gives way to the ivory paper of the page (a dark table and a light
 * page can only be crossed through their mid-tones, so the eye is given the photograph
 * to follow). Last, the print dissolves into the page's own photograph.
 * `filmEnded`: the film reached its last frame (otherwise it stopped early, and that last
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

  // 0. The 3D envelope (and the photograph, tucked inside it) takes the film's place.
  const at = filmEnded ? 0 : 0.8;
  if (!filmEnded) tl.to(env.filmEnd, { opacity: 1, duration: at }, 0);
  tl.set([env.envelope, env.flight], { opacity: 1 }, at).set(env.print, { '--hidden': 100 }, at);

  // 1. The flap lifts on its hinge and opens onto the table. Its shadow on the envelope goes
  //    with it, and its own outside darkens as it turns from the light; turned over, its
  //    inside lands in the light, casting a soft shadow along the hinge.
  const FLAP_AT = at + 0.3;
  const FLAP = 1.3;
  const half = FLAP / 2;
  tl.to(env.flap, { rotationX: 179.7, duration: FLAP, ease: 'power2.inOut' }, FLAP_AT)
    .to(env.under, { opacity: 1, duration: half, ease: 'sine.out' }, FLAP_AT)
    .to(env.flapShade, { opacity: 0.22, duration: half, ease: 'sine.in' }, FLAP_AT)
    .fromTo(env.flapInsideShade, { opacity: 0.22 }, { opacity: 0, duration: half, ease: 'sine.out' }, FLAP_AT + half)
    .to(env.hingeShade, { opacity: 1, duration: half, ease: 'sine.in' }, FLAP_AT)
    .to(env.hingeShade, { opacity: 0.45, duration: half, ease: 'sine.out' }, FLAP_AT + half);

  // 2. The photograph slides out of the envelope, over the open flap, until it is clear of
  //    it. (`--hidden`, the part still inside, follows the same ease, so they stay in step.)
  const SLIDE_AT = FLAP_AT + FLAP - 0.15;
  const SLIDE = 1.4;
  const css = getComputedStyle(env.print);
  const height = parseFloat(css.getPropertyValue('--h'));
  const inside = parseFloat(css.getPropertyValue('--oy'));
  tl.to(
    env.print,
    { '--oy': inside - height - DRAWN_CLEAR, '--hidden': (-DRAWN_CLEAR / height) * 100, duration: SLIDE, ease: 'power2.inOut' },
    SLIDE_AT,
  );

  // 3. It rises from the table, turns towards the visitor and settles on the page's
  //    photograph — the same picture, size and framing; its paper margin and the table's
  //    dim light leave it on the way. (The place is measured as it starts.) The table gives
  //    way to the paper around it; the skip link, light on the dark table, darkens with it.
  const LIFT_AT = SLIDE_AT + SLIDE + 0.15;
  const LIFT = 2.1;
  if (frame) {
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
        '--pad': 0,
        '--dim': 0,
        duration: LIFT,
        ease: 'power2.inOut',
      },
      LIFT_AT,
    );
  }
  const LIGHT_AT = LIFT_AT + 0.4;
  const LIGHT = 1.4;
  tl.to(film, { opacity: 0, duration: LIGHT }, LIGHT_AT)
    .add(fadeTableGutter({ duration: LIGHT, ease: 'sine.inOut' }), LIGHT_AT)
    .to(p.skip, { color: '#5c5248' /* --color-ink-soft */, duration: LIGHT }, LIGHT_AT);

  // 4. Hand-over: the page's photograph is exactly under the print now. The scene's paper
  //    (the page's own) goes; the print dissolves into the page's photograph, whose lower
  //    edge melts into the paper; the names and the countdown follow.
  const LAND = LIFT_AT + LIFT;
  if (frame) tl.set(frame, { opacity: 1 }, LAND);
  return tl
    .to(p.backdrop, { opacity: 0, duration: 0.6 }, LAND)
    .to(env.print, { opacity: 0, duration: 1 }, LAND + 0.1)
    .call(cb.onReveal, undefined, LAND + 0.2);
}
