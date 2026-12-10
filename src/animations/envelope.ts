/**
 * Envelope choreography (GSAP).
 *
 *   idle     the envelope floats and follows the mouse with a slight tilt
 *   opening  seal is pressed and cracks → flap turns open → card rises   (~2.5 s)
 *   reveal   the card's photograph lifts off and grows into the
 *            introduction photograph, pixel-aligned (FLIP)              (~1.3 s)
 *            then dissolves onto the page photograph                    (~0.9 s)
 *
 * The visitor can skip at any time (tap, swipe, scroll or the skip button).
 */
import { gsap } from './gsap';

const PART_NAMES = [
  'backdrop',
  'greeting',
  'button',
  'cta',
  'float',
  'tilt',
  'ground',
  'envelope',
  'flap',
  'flapShade',
  'flapInnerShade',
  'flapShadow',
  'card',
  'cardPhoto',
  'seal',
  'sealWhole',
  'sealLeft',
  'sealRight',
  'halo',
  'reveal',
] as const;

export type EnvelopePartName = (typeof PART_NAMES)[number];
export type EnvelopeParts = Record<EnvelopePartName, HTMLElement> & { scene: HTMLElement };

/** Collects every `[data-env="…"]` element of the scene. */
export function getEnvelopeParts(scene: HTMLElement): EnvelopeParts {
  const parts = { scene } as EnvelopeParts;
  for (const name of PART_NAMES) {
    const el = scene.querySelector<HTMLElement>(`[data-env="${name}"]`);
    if (!el) throw new Error(`Envelope part "${name}" is missing`);
    parts[name] = el;
  }
  return parts;
}

export function setupEnvelope(p: EnvelopeParts) {
  gsap.set(p.flap, { transformPerspective: 900, rotationX: 0 });
}

/** First impression: the message and the envelope drift softly into place. */
export function entrance(p: EnvelopeParts) {
  return gsap
    .timeline({ delay: 0.15 })
    .from(p.backdrop, { opacity: 0, duration: 0.9, ease: 'power1.out' }, 0)
    .from(p.greeting, { opacity: 0, y: 16, duration: 1.4 }, 0.2)
    .from(p.tilt, { opacity: 0, y: 40, rotationX: 14, duration: 1.6, ease: 'power3.out' }, 0.35)
    .from(p.ground, { opacity: 0, duration: 1.4 }, 0.5)
    .from(p.cta, { opacity: 0, y: 10, duration: 1.2 }, 0.9);
}

/** A slow breathing float while the envelope waits to be opened. */
export function idleFloat(p: EnvelopeParts) {
  return gsap
    .timeline({ repeat: -1, yoyo: true, defaults: { duration: 2.8, ease: 'sine.inOut' } })
    .to(p.float, { y: -7 }, 0)
    .to(p.ground, { scaleX: 0.93, opacity: 0.7 }, 0);
}

/** Desktop only: the envelope leans gently towards the mouse. Returns a cleanup function. */
export function pointerTilt(p: EnvelopeParts) {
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

/** Seal → flap → card. */
export function openingTimeline(p: EnvelopeParts) {
  const tl = gsap.timeline({ defaults: { ease: 'power2.inOut' } });

  // Settle: straighten the envelope and quiet the interface.
  tl.to(p.tilt, { rotationX: 0, rotationY: 0, duration: 0.5, ease: 'power2.out' }, 0)
    .to(p.float, { y: 0, duration: 0.5, ease: 'power2.out' }, 0)
    .to(p.ground, { scaleX: 1, opacity: 1, duration: 0.5 }, 0)
    .to(p.greeting, { opacity: 0, y: -12, duration: 0.6, ease: 'power2.out' }, 0)
    .to(p.cta, { opacity: 0, y: 12, duration: 0.5, ease: 'power2.out' }, 0)
    .to(p.halo, { opacity: 0, duration: 0.2 }, 0);

  // 1 — The seal is pressed, cracks in two and falls away.
  tl.to(p.seal, { scale: 0.9, duration: 0.14, ease: 'power2.in' }, 0.05)
    .to(p.seal, { scale: 1.03, duration: 0.24, ease: 'back.out(3)' }, 0.19)
    .set(p.sealWhole, { visibility: 'hidden' }, 0.3)
    .set([p.sealLeft, p.sealRight], { visibility: 'visible' }, 0.3)
    .to(p.sealLeft, { xPercent: -18, yPercent: 30, rotation: -20, opacity: 0, duration: 0.75, ease: 'power2.in' }, 0.32)
    .to(p.sealRight, { xPercent: 18, yPercent: 36, rotation: 16, opacity: 0, duration: 0.75, ease: 'power2.in' }, 0.34);

  // 2 — The flap turns open on its fold. At 90° (edge-on) it slips behind the card.
  tl.to(p.flapShadow, { opacity: 0, duration: 0.35, ease: 'power1.out' }, 0.62)
    .to(p.flap, { rotationX: 180, duration: 1, ease: 'power2.inOut' }, 0.62)
    .to(p.flapShade, { opacity: 1, duration: 0.5, ease: 'power1.in' }, 0.62)
    .set(p.flap, { zIndex: 2 }, 1.12)
    .fromTo(p.flapInnerShade, { opacity: 1 }, { opacity: 0, duration: 0.5, ease: 'power1.out' }, 1.12);

  // 3 — The card rises out; the envelope sinks a little to keep the scene centred.
  tl.to(p.card, { yPercent: -74, duration: 1.2, ease: 'power3.inOut' }, 1.3)
    .to(p.envelope, { y: () => p.envelope.offsetHeight * 0.32, duration: 1.2, ease: 'power3.inOut' }, 1.3)
    .to(p.ground, { y: () => p.envelope.offsetHeight * 0.32, opacity: 0.55, duration: 1.2, ease: 'power3.inOut' }, 1.3);

  return tl;
}

/**
 * The photograph lifts off the card and grows to exactly where the introduction
 * photograph sits on the page, while the envelope sinks away and the paper backdrop
 * dissolves. When it lands, the page photo takes over seamlessly (same image, same crop).
 */
export function revealTimeline(p: EnvelopeParts, target: DOMRect) {
  const from = p.cardPhoto.getBoundingClientRect();

  gsap.set(p.reveal, {
    left: from.left,
    top: from.top,
    width: from.width,
    height: from.height,
    visibility: 'visible',
  });
  gsap.set(p.cardPhoto, { visibility: 'hidden' });

  return gsap
    .timeline()
    .to(
      p.reveal,
      {
        left: target.left,
        top: target.top,
        width: target.width,
        height: target.height,
        duration: 1.35,
        ease: 'expo.inOut',
      },
      0,
    )
    .to(p.float, { y: '+=48', scale: 0.94, opacity: 0, duration: 0.9, ease: 'power2.in' }, 0.05)
    .to(p.ground, { opacity: 0, duration: 0.6 }, 0.05)
    .to(p.backdrop, { opacity: 0, duration: 1.1, ease: 'power1.inOut' }, 0.3);
}

/**
 * The flying photograph has landed on the page photograph (same image, same crop).
 * Dissolving it reveals the page version underneath, whose edges fade into the paper.
 */
export function handOver(p: EnvelopeParts, onComplete: () => void) {
  return gsap.to(p.reveal, { opacity: 0, duration: 0.9, ease: 'power1.inOut', onComplete });
}
