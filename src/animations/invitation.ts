/**
 * Ribbon-tied invitation — choreography (GSAP).
 *
 *   idle      the invitation drifts in (opacity + scale), floats and leans towards the mouse
 *   opening   one master timeline, started by the first tap / click:
 *     0.00  settle    the scene quiets, the greeting and the call to action withdraw
 *     0.05  untie     a tail is tugged, the loops relax, the knot comes loose and the
 *                     ribbon slides apart and falls away, piece by piece     (~1.45 s)
 *     1.10  unfold    the two halves of the card turn open like a book (3D) while the
 *                     photograph inside comes out of their shadow            (~1.4 s)
 *     2.30  flight    the photograph detaches and grows into the first page's photo
 *                     (transform + clip-path, pixel-aligned at landing)      (1.4 s)
 *     3.50  hand-over the page appears under it; it dissolves onto the identical
 *                     page photograph                                         (0.85 s)
 *     4.45  done      the scene is removed and scrolling is released
 *
 * Only transforms, opacity and clip-path are animated. The visitor can skip at any time.
 */
import { gsap } from './gsap';

const PART_NAMES = [
  'backdrop',
  'greeting',
  'cta',
  'float',
  'tilt',
  'camera',
  'ground',
  'invitation',
  'flapLeft',
  'flapRight',
  'shadeLeftFront',
  'shadeLeftBack',
  'shadeRightFront',
  'shadeRightBack',
  'insideShade',
  'photo',
  'bandLeft',
  'bandRight',
  'sprig',
  'tailLeft',
  'tailRight',
  'loopLeft',
  'loopRight',
  'knot',
  'flyer',
] as const;

type PartName = (typeof PART_NAMES)[number];
export type InvitationParts = Record<PartName, HTMLElement> & {
  scene: HTMLElement;
  /** The photograph printed inside the invitation. */
  photoImg: HTMLImageElement;
  /** Its copy that flies to the first page. */
  flyerImg: HTMLImageElement;
};

/** Collects every `[data-inv="…"]` element of the scene. */
export function getInvitationParts(scene: HTMLElement): InvitationParts {
  const parts = { scene } as InvitationParts;
  for (const name of PART_NAMES) {
    const el = scene.querySelector<HTMLElement>(`[data-inv="${name}"]`);
    if (!el) throw new Error(`Invitation part "${name}" is missing`);
    parts[name] = el;
  }
  const photoImg = parts.photo.querySelector('img');
  const flyerImg = parts.flyer.querySelector('img');
  if (!photoImg || !flyerImg) throw new Error('Invitation photographs are missing');
  return Object.assign(parts, { photoImg, flyerImg });
}

/** Resting pose of the bow and the card. */
export function setupInvitation(p: InvitationParts) {
  gsap.set([p.flapLeft, p.flapRight], { rotationY: 0 });
  gsap.set(p.loopLeft, { rotation: 5 });
  gsap.set(p.loopRight, { rotation: -5 });
  gsap.set(p.tailLeft, { rotation: 17 });
  gsap.set(p.tailRight, { rotation: -14 });
  gsap.set(p.sprig, { rotation: -4 });
  // The photograph waits inside slightly close; it eases back as the card opens.
  gsap.set(p.photoImg, { scale: 1.12 });
}

/** Stage 1: the invitation appears — opacity and scale only, no bounce. */
export function entrance(p: InvitationParts) {
  return gsap
    .timeline({ delay: 0.1 })
    .from(p.backdrop, { opacity: 0, duration: 0.8, ease: 'power1.out' }, 0)
    .from(p.tilt, { opacity: 0, scale: 0.93, y: 14, duration: 0.8, ease: 'power2.out' }, 0.05)
    .from(p.ground, { opacity: 0, scaleX: 0.8, duration: 0.8, ease: 'power2.out' }, 0.15)
    .from(p.greeting, { opacity: 0, y: 14, duration: 1.1, ease: 'power2.out' }, 0.25)
    .from(p.cta, { opacity: 0, y: 10, duration: 1, ease: 'power2.out' }, 0.6);
}

/** While waiting: a slow breathing float and an almost imperceptible camera drift. */
export function idle(p: InvitationParts) {
  return [
    // Starts after the entrance, so it never fights it for the shadow's opacity.
    gsap
      .timeline({ delay: 1, repeat: -1, yoyo: true, defaults: { duration: 2.8, ease: 'sine.inOut' } })
      .to(p.float, { y: -6 }, 0)
      .to(p.ground, { scaleX: 0.94, opacity: 0.75 }, 0),
    gsap.to(p.camera, { scale: 1.025, duration: 7, ease: 'sine.inOut', repeat: -1, yoyo: true }),
  ];
}

/** Desktop only: the invitation leans gently towards the mouse. Returns a cleanup function. */
export function pointerTilt(p: InvitationParts) {
  const rx = gsap.quickTo(p.tilt, 'rotationX', { duration: 1, ease: 'power3.out' });
  const ry = gsap.quickTo(p.tilt, 'rotationY', { duration: 1, ease: 'power3.out' });
  const onMove = (e: PointerEvent) => {
    if (e.pointerType !== 'mouse') return;
    ry((e.clientX / window.innerWidth - 0.5) * 10);
    rx(-(e.clientY / window.innerHeight - 0.5) * 8);
  };
  const reset = () => {
    rx(0);
    ry(0);
  };
  p.scene.addEventListener('pointermove', onMove);
  p.scene.addEventListener('pointerleave', reset);
  return () => {
    p.scene.removeEventListener('pointermove', onMove);
    p.scene.removeEventListener('pointerleave', reset);
  };
}

/** Straighten the invitation and withdraw the interface around it. */
function settle(p: InvitationParts) {
  return gsap
    .timeline({ defaults: { duration: 0.5, ease: 'power2.out' } })
    .to(p.tilt, { rotationX: 0, rotationY: 0 }, 0)
    .to(p.float, { y: 0 }, 0)
    .to(p.camera, { scale: 1 }, 0)
    .to(p.ground, { scaleX: 1, opacity: 1 }, 0)
    .to(p.greeting, { opacity: 0, y: -12, duration: 0.6 }, 0)
    .to(p.cta, { opacity: 0, y: 12 }, 0);
}

/**
 * A ribbon piece slides and falls away under its own weight (accelerating, `power2.in`).
 * It stays fully visible while it moves and only fades during the last part of the fall —
 * never a plain fade.
 */
function fallAway(tl: gsap.core.Timeline, target: HTMLElement, vars: gsap.TweenVars, at: number, duration = 0.9) {
  tl.to(target, { ...vars, duration, ease: 'power2.in' }, at).to(
    target,
    { opacity: 0, duration: duration * 0.4, ease: 'power1.in' },
    at + duration * 0.6,
  );
}

/** Stage 2: the bow comes undone and the ribbon falls away, piece by piece. */
function untie(p: InvitationParts) {
  const w = () => p.invitation.offsetWidth;
  const fall = () => window.innerHeight * 0.55;
  const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });

  // The tug: one tail is drawn down; the knot gives a little.
  tl.to(p.tailRight, { rotation: -23, y: () => w() * 0.03, duration: 0.32, ease: 'power2.out' }, 0)
    .to(p.knot, { scaleX: 1.05, scaleY: 0.94, duration: 0.24, ease: 'power2.out' }, 0.03);

  // The loops relax: they lose their fullness and droop towards the knot.
  tl.to(p.loopLeft, { rotation: -26, scaleX: 0.62, scaleY: 0.8, duration: 0.68 }, 0.14)
    .to(p.loopRight, { rotation: 28, scaleX: 0.6, scaleY: 0.78, duration: 0.68 }, 0.22);

  // The knot comes loose.
  tl.to(p.knot, { scaleX: 0.84, scaleY: 0.9, rotation: 9, y: () => w() * 0.015, duration: 0.42 }, 0.38);

  // The ends slide apart in opposite directions and everything falls, down and to the side.
  fallAway(tl, p.tailLeft, { x: () => -w() * 0.2, y: fall, rotation: 46 }, 0.6);
  fallAway(tl, p.tailRight, { x: () => w() * 0.24, y: fall, rotation: -50 }, 0.64);
  fallAway(tl, p.bandLeft, { xPercent: -72, y: () => fall() * 0.75, rotation: -10 }, 0.55, 0.95);
  fallAway(tl, p.bandRight, { xPercent: 72, y: () => fall() * 0.75, rotation: 10 }, 0.61, 0.95);
  fallAway(tl, p.loopLeft, { x: () => -w() * 0.1, y: fall, rotation: -68 }, 0.74, 0.85);
  fallAway(tl, p.loopRight, { x: () => w() * 0.12, y: fall, rotation: 72 }, 0.8, 0.85);
  fallAway(tl, p.knot, { y: fall, rotation: 34 }, 0.82, 0.8);
  fallAway(tl, p.sprig, { x: () => w() * 0.08, y: fall, rotation: 26 }, 0.7, 0.9);

  return tl;
}

/** Stage 3 (+ the start of stage 4): the card opens like a book and the photograph comes into the light. */
function unfold(p: InvitationParts) {
  return (
    gsap
      .timeline({ defaults: { ease: 'power2.inOut' } })
      .to(p.flapLeft, { rotationY: -168, duration: 1.35 }, 0)
      .to(p.flapRight, { rotationY: 168, duration: 1.35 }, 0.08)
      // Outsides darken as they turn away from the light; insides brighten as they land.
      .to([p.shadeLeftFront, p.shadeRightFront], { opacity: 0.55, duration: 0.68, ease: 'power1.in' }, 0)
      .to([p.shadeLeftBack, p.shadeRightBack], { opacity: 0.06, duration: 0.7, ease: 'power1.out' }, 0.7)
      // The inside page leaves the shadow of the halves; the photograph eases back from its close-up.
      .to(p.insideShade, { opacity: 0, duration: 1.2, ease: 'power1.inOut' }, 0.1)
      .to(p.photoImg, { scale: 1, duration: 1.3, ease: 'power2.out' }, 0.05)
      // The shadow spreads with the open card; the camera moves in towards the photograph.
      .to(p.ground, { scaleX: 1.85, opacity: 0.8, duration: 1.35 }, 0)
      .to(p.camera, { scale: 1.08, duration: 1.35 }, 0)
  );
}

// ── Flight geometry ─────────────────────────────────────────────────────────

interface Rect {
  left: number;
  top: number;
  width: number;
  height: number;
}

/** `object-position` as fractions, e.g. "50% 40%" → [0.5, 0.4]. */
function objectPosition(img: HTMLImageElement): [number, number] {
  const [x = '50%', y = '50%'] = getComputedStyle(img).objectPosition.split(' ');
  const fraction = (v: string) => (v.endsWith('%') ? parseFloat(v) / 100 : 0.5);
  return [fraction(x), fraction(y)];
}

function naturalSize(img: HTMLImageElement): [number, number] {
  if (img.naturalWidth && img.naturalHeight) return [img.naturalWidth, img.naturalHeight];
  const w = Number(img.getAttribute('width'));
  const h = Number(img.getAttribute('height'));
  return w && h ? [w, h] : [img.offsetWidth || 1, img.offsetHeight || 1];
}

/** Where the whole picture is drawn when it covers `box` (object-fit: cover). */
function coverRect(box: Rect, [nw, nh]: [number, number], [px, py]: [number, number]): Rect {
  const k = Math.max(box.width / nw, box.height / nh);
  const width = nw * k;
  const height = nh * k;
  return { left: box.left + (box.width - width) * px, top: box.top + (box.height - height) * py, width, height };
}

const px = (n: number) => `${Math.round(n * 100) / 100}px`;
/** A window inside `stage`, as a clip-path. */
const insetOf = (r: Rect, stage: Rect) =>
  `inset(${px(r.top - stage.top)} ${px(stage.left + stage.width - r.left - r.width)} ${px(
    stage.top + stage.height - r.top - r.height,
  )} ${px(r.left - stage.left)})`;

/**
 * The flying photograph is the whole picture, sized as it will be drawn on the page
 * and moved with transforms only; a clip-path window shows exactly the part visible in
 * the invitation, then exactly the part visible on the page.
 */
function measureFlight(p: InvitationParts, target: HTMLElement) {
  const frame = target.getBoundingClientRect();
  if (frame.width < 1 || frame.height < 1) return null;
  const targetImg = target.querySelector('img');
  const stage = p.flyer.getBoundingClientRect();
  const natural = naturalSize(p.photoImg);

  const from = coverRect(p.photoImg.getBoundingClientRect(), natural, objectPosition(p.photoImg));
  const to = coverRect(
    targetImg?.getBoundingClientRect() ?? frame,
    natural,
    objectPosition(targetImg ?? p.photoImg),
  );

  return {
    size: { width: to.width, height: to.height },
    from: {
      x: from.left - stage.left,
      y: from.top - stage.top,
      scale: from.width / to.width,
      clip: insetOf(p.photo.getBoundingClientRect(), stage),
    },
    to: { x: to.left - stage.left, y: to.top - stage.top, clip: insetOf(frame, stage) },
  };
}

/** Gets going soon after the card is open, then lands softly. */
const FLIGHT_EASE = 'power3.inOut';

export interface OpeningCallbacks {
  /** The first page's photo frame — measured at the moment the photograph lifts off. */
  target: () => HTMLElement | null;
  /** The flying photograph now covers the page photograph exactly. */
  onLand: () => void;
  /** There is nowhere to land (e.g. the page photo is hidden): finish another way. */
  onNoTarget: () => void;
  /** Everything is done; the scene can be removed. */
  onComplete: () => void;
}

/** The master timeline: settle → untie → unfold → flight → hand-over. Plays once. */
export function openingTimeline(p: InvitationParts, cb: OpeningCallbacks) {
  const flight = { x: 0, y: 0, clip: 'inset(0px 0px 0px 0px)' };
  const tl = gsap.timeline();

  // The flight starts while the halves are still settling open, so the photograph never waits.
  tl.add(settle(p), 0).add(untie(p), 0.05).add(unfold(p), 1.1).addLabel('flight', 2.3);

  // Stage 4 → 5: the photograph lifts off the card and grows into the first page.
  tl.call(
    () => {
      const target = cb.target();
      const geometry = target && measureFlight(p, target);
      if (!geometry) {
        tl.kill();
        cb.onNoTarget();
        return;
      }
      gsap.set(p.flyerImg, { ...geometry.size, x: geometry.from.x, y: geometry.from.y, scale: geometry.from.scale });
      gsap.set(p.flyer, { clipPath: geometry.from.clip, visibility: 'visible' });
      gsap.set(p.photo, { visibility: 'hidden' });
      Object.assign(flight, geometry.to);
    },
    undefined,
    'flight',
  )
    // Function-based values are read when the tweens start — just after the call above.
    .to(p.flyerImg, { x: () => flight.x, y: () => flight.y, scale: 1, duration: 1.4, ease: FLIGHT_EASE }, 'flight')
    .to(p.flyer, { clipPath: () => flight.clip, duration: 1.4, ease: FLIGHT_EASE }, 'flight')
    // The invitation withdraws while the paper backdrop dissolves into the page.
    .to(p.camera, { opacity: 0, scale: 1, y: 26, duration: 0.95, ease: 'power2.in' }, 'flight+=0.05')
    .to(p.ground, { opacity: 0, duration: 0.6, ease: 'power1.out' }, 'flight+=0.05')
    .to(p.backdrop, { opacity: 0, duration: 1.1, ease: 'power1.inOut' }, 'flight+=0.3')
    // At 86% of the flight the photo is already >99% in place; the page photo under it
    // can appear now (its edges are masked into the paper, so nothing peeks out).
    .addLabel('land', 'flight+=1.2')
    .call(cb.onLand, undefined, 'land')
    // Dissolving the flying photo reveals the page photo underneath (same image, same crop),
    // whose edges melt into the paper.
    .to(p.flyer, { opacity: 0, duration: 0.85, ease: 'power1.inOut' }, 'flight+=1.3')
    .call(cb.onComplete);

  return tl;
}
