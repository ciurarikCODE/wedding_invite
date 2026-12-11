/**
 * Ribbon-tied invitation — choreography (GSAP).
 *
 * The aim is a real invitation being undone by hand, filmed in still, warm light:
 * the paper never moves on its own, the ribbon stays one continuous piece of satin,
 * and the photograph is discovered inside the card rather than thrown at the screen.
 *
 * FILM (the default): the opening scene is a short film — an envelope on a dark table,
 * tied with champagne satin. The tap plays it once (see RibbonInvitation / film.ts):
 *     0.0   film       the bow comes undone and the ribbon falls onto the envelope  ~4.6 s
 *     ~4.6  exchange   on the same dark table, the envelope leaves and the invitation
 *                      card is laid in its place — one after the other, never both  ~1.9 s
 *     ~6.5  unfold     the card opens on the table and its photograph is revealed (below)
 *     ~8.2  light      around the open card, the table gives way to the ivory paper 1.2 s
 *     then  hand-over exactly as below.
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
 * Only transforms and opacity are tweened (and the skip link's colour).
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

type PartName = (typeof PART_NAMES)[number];
export type InvitationParts = Record<PartName, HTMLElement> & {
  scene: HTMLElement;
  /** The opening film's frame — only while the scene opens with the film. */
  film: HTMLElement | null;
};

/** Collects every `[data-inv="…"]` element of the scene. */
export function getInvitationParts(scene: HTMLElement): InvitationParts {
  const parts = { scene } as InvitationParts;
  for (const name of PART_NAMES) {
    const el = scene.querySelector<HTMLElement>(`[data-inv="${name}"]`);
    if (!el) throw new Error(`Invitation part "${name}" is missing`);
    parts[name] = el;
  }
  parts.film = scene.querySelector<HTMLElement>('[data-inv="film"]');
  return parts;
}

/**
 * The scrollbar gutter, kept while the page is held still (screens with a classic
 * scrollbar), shows the page's background rather than the scene. With the film, that
 * background is the table's edge until the table fades (invitation.css, `--inv-gutter`).
 */
const pageRoot = () => document.documentElement;

/** Fades the table's colour out of the scrollbar gutter, with the table. */
export function fadeTableGutter(vars: gsap.TweenVars) {
  return gsap.to(pageRoot(), { '--inv-gutter': 0, ...vars });
}

/**
 * With the film, the card waits for its turn at this opacity — invisible (a third of one
 * colour level), but not 0: at 0 the browser would not paint it at all, and painting it for
 * the first time (paper grain, 3D halves, photograph) stalls the screen for ~150 ms just as
 * it is meant to appear.
 */
const UNSEEN = 0.002;

/** Resting pose of the bow and the card. With the film, the card waits, unseen, for its turn. */
export function setupInvitation(p: InvitationParts) {
  if (p.film) {
    gsap.set([p.card, p.ground], { opacity: UNSEEN });
    gsap.set(pageRoot(), { '--inv-gutter': 1 });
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

/** Unfold → reveal (rest) → hand-over, from `at` on. Shared by both openings. */
function openAndHandOver(tl: gsap.core.Timeline, p: InvitationParts, cb: OpeningCallbacks, at: number) {
  // The photograph is fully lit ~1.85 s into the unfold; let it rest.
  return tl.add(unfold(p), at).add(handOver(p, cb.target(), cb.onReveal), at + 1.85 + HOLD);
}

/** CARD: the master timeline — settle → untie → unfold → reveal → hand-over. Plays once. */
export function openingTimeline(p: InvitationParts, cb: OpeningCallbacks) {
  const tl = gsap.timeline({ onComplete: cb.onComplete });
  const { tl: untying, clearAt } = untie(p);

  tl.add(settle(p), 0).add(untying, 0.1);
  // The card opens only once the ribbon has left it.
  return openAndHandOver(tl, p, cb, 0.1 + clearAt);
}

/**
 * FILM: everything after the film. The table stays; only what lies on it changes.
 * The envelope (with its ribbon) leaves the picture, and the invitation card, freed of
 * its ribbon, is laid in its place on the same table — one after the other, never both.
 * It opens there and its photograph comes into the light; only then does the table give
 * way to the ivory paper of the page, around the still, open card (quickly: a dark table
 * and a light page can only be crossed through their mid-tones, so they are kept short,
 * and the eye has the photograph to hold on to). Then the hand-over, as usual.
 * (The film and the card are different objects seen from different angles, so one is
 * exchanged for the other rather than morphed into it.)
 */
export function afterFilmTimeline(p: InvitationParts, film: HTMLElement, cb: OpeningCallbacks) {
  const tl = gsap.timeline({ onComplete: cb.onComplete, defaults: { ease: 'sine.inOut' } });
  const video = film.querySelector('video');
  const CARD_IN = 0.75;
  const CARD_FADE = 0.85;
  const OPEN_AT = CARD_IN + CARD_FADE + 0.3;
  // The halves have landed and the photograph is (nearly) lit.
  const LIGHT_AT = OPEN_AT + 1.7;

  // 1. The envelope leaves the table (the stage under the film is the same table).
  tl.to(video ?? film, { opacity: 0, duration: 0.9 }, 0)
    // 2. … and the card is laid where it lay — as the envelope is all but gone.
    .fromTo(p.card, { opacity: UNSEEN, scale: 0.985 }, { opacity: 1, scale: 1, duration: CARD_FADE, ease: 'sine.out' }, CARD_IN)
    .fromTo(p.ground, { opacity: UNSEEN }, { opacity: 1, duration: CARD_FADE }, CARD_IN)
    // 3. (it opens — below.) Then the table gives way to the paper behind it; the skip
    //    link, light on the dark table, darkens with it.
    .to(film, { opacity: 0, duration: 1.2, ease: 'power2.inOut' }, LIGHT_AT)
    .add(fadeTableGutter({ duration: 1.2, ease: 'power2.inOut' }), LIGHT_AT)
    .to(p.skip, { color: '#5c5248' /* --color-ink-soft */, duration: 1.2, ease: 'power2.inOut' }, LIGHT_AT);

  return openAndHandOver(tl, p, cb, OPEN_AT);
}
