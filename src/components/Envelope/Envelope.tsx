import { type RefObject, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import {
  entrance,
  getEnvelopeParts,
  handOver,
  idleFloat,
  openingTimeline,
  pointerTilt,
  revealTimeline,
  setupEnvelope,
} from '../../animations/envelope';
import { gsap, prefersReducedMotion, useGSAP } from '../../animations/gsap';
import { wedding } from '../../config/wedding.config';
import { coupleTitle, guestGreeting } from '../../lib/wedding';
import { ResponsiveImage } from '../ResponsiveImage/ResponsiveImage';
import { WaxSeal } from '../WaxSeal/WaxSeal';

/** Must match the introduction photo so the card, the flying photo and the page share one download. */
export const HERO_SIZES = '(min-width: 1024px) 54vw, 100vw';

/** Ignore "skip" gestures for a moment after opening, so a double-tap doesn't skip the show. */
const SKIP_GUARD_MS = 700;

type SceneState = 'sealed' | 'opening' | 'leaving';

interface EnvelopeProps {
  /** Where the photograph should land — the introduction's photo frame. */
  heroMediaRef: RefObject<HTMLElement | null>;
  /** The page photo should become visible (the flying photo is exactly on top of it). */
  onReveal: () => void;
  /** The scene can be removed. */
  onDone: () => void;
}

export function Envelope({ heroMediaRef, onReveal, onDone }: EnvelopeProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<SceneState>('sealed');
  const stateRef = useRef<SceneState>('sealed');
  const openedAt = useRef(0);
  const timelines = useRef<gsap.core.Animation[]>([]);
  const greeting = useMemo(() => guestGreeting(), []);
  const { labels } = wedding;

  const go = (next: SceneState) => {
    stateRef.current = next;
    setState(next);
  };

  // Idle state: entrance, breathing float, mouse tilt.
  useGSAP(
    () => {
      const p = getEnvelopeParts(sceneRef.current!);
      setupEnvelope(p);
      if (prefersReducedMotion()) return;
      timelines.current.push(entrance(p), idleFloat(p));
      return pointerTilt(p);
    },
    { scope: sceneRef },
  );

  // Animations started from event handlers are killed explicitly on unmount.
  useEffect(() => {
    const running = timelines;
    return () => running.current.forEach((t) => t.kill());
  }, []);

  /** Crossfade straight to the page — used for skipping and for reduced motion. */
  function leave() {
    if (stateRef.current === 'leaving') return;
    go('leaving');
    timelines.current.forEach((t) => t.kill());
    onReveal();
    timelines.current = [
      gsap.to(sceneRef.current, {
        opacity: 0,
        duration: prefersReducedMotion() ? 0.6 : 0.5,
        ease: 'power1.out',
        onComplete: onDone,
      }),
    ];
  }

  function open() {
    if (stateRef.current !== 'sealed') return;
    go('opening');
    openedAt.current = performance.now();
    if (prefersReducedMotion()) {
      leave();
      return;
    }

    // Finish the entrance instantly and stop idling before the opening takes over.
    timelines.current.forEach((t) => t.progress(1).kill());

    const p = getEnvelopeParts(sceneRef.current!);
    const opening = openingTimeline(p);
    opening.call(() => {
      const target = heroMediaRef.current?.getBoundingClientRect();
      if (!target || target.width === 0) {
        leave();
        return;
      }
      const reveal = revealTimeline(p, target);
      reveal.eventCallback('onComplete', () => {
        // The flying photo now covers the page photo exactly. Show the page photo
        // underneath and dissolve the flying one away, so its edges melt into the
        // paper instead of switching in a single frame.
        go('leaving');
        onReveal();
        timelines.current.push(handOver(p, onDone));
      });
      timelines.current.push(reveal);
    });
    timelines.current = [opening];
  }

  /** Taps / swipes / scrolls: open when sealed, skip while the animation plays. */
  function nudge(isNewGesture = true) {
    if (stateRef.current === 'sealed') open();
    else if (
      stateRef.current === 'opening' &&
      isNewGesture &&
      performance.now() - openedAt.current > SKIP_GUARD_MS
    ) {
      leave();
    }
  }

  const onGesture = useEffectEvent((isNewGesture: boolean) => nudge(isNewGesture));
  const onEscape = useEffectEvent(() => {
    if (stateRef.current === 'opening') leave();
  });

  useEffect(() => {
    const scene = sceneRef.current!;
    let touchStartY = 0;
    let touchHandled = false;
    let lastWheel = 0;

    const onTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0]?.clientY ?? 0;
      touchHandled = false;
    };
    const onTouchMove = (e: TouchEvent) => {
      if (touchHandled) return;
      if (touchStartY - (e.touches[0]?.clientY ?? touchStartY) > 36) {
        touchHandled = true;
        onGesture(true);
      }
    };
    const onWheel = (e: WheelEvent) => {
      // Trackpads keep firing wheel events after a flick; only a fresh gesture counts.
      const now = performance.now();
      const fresh = now - lastWheel > 350;
      lastWheel = now;
      if (e.deltaY > 8) onGesture(fresh);
    };
    const onKey = (e: KeyboardEvent) => {
      if (['ArrowDown', 'PageDown', 'End'].includes(e.key)) {
        e.preventDefault();
        onGesture(true);
      } else if (e.key === 'Escape') {
        onEscape();
      }
    };

    scene.addEventListener('touchstart', onTouchStart, { passive: true });
    scene.addEventListener('touchmove', onTouchMove, { passive: true });
    scene.addEventListener('wheel', onWheel, { passive: true });
    window.addEventListener('keydown', onKey);
    return () => {
      scene.removeEventListener('touchstart', onTouchStart);
      scene.removeEventListener('touchmove', onTouchMove);
      scene.removeEventListener('wheel', onWheel);
      window.removeEventListener('keydown', onKey);
    };
    // Handlers only read refs, so they are bound once.
  }, []);

  return (
    <div
      ref={sceneRef}
      className="env-scene"
      data-state={state}
      role="dialog"
      aria-modal="true"
      aria-labelledby="env-greeting"
      onClick={() => {
        if (stateRef.current === 'opening') nudge();
      }}
      style={state === 'leaving' ? { pointerEvents: 'none' } : undefined}
    >
      <div className="env-backdrop" data-env="backdrop" aria-hidden="true" />

      <div className="env-stage">
        <p id="env-greeting" className="env-greeting" data-env="greeting">
          <span className="env-greeting-eyebrow eyebrow">{coupleTitle}</span>
          {greeting}
        </p>

        <button
          type="button"
          className="env-button"
          data-env="button"
          onClick={open}
          aria-label={`${labels.openInvitation} — ${coupleTitle}`}
          aria-disabled={state !== 'sealed'}
        >
          <span className="env-holder">
          <span className="env-float" data-env="float">
            <span className="env-tilt" data-env="tilt">
              <span className="envelope" data-env="envelope">
                <span className="env-back">
                  <span className="env-liner" />
                </span>

                <span className="env-card" data-env="card">
                  <span className="env-card-photo" data-env="cardPhoto">
                    <ResponsiveImage image={wedding.images.hero} sizes={HERO_SIZES} priority alt="" />
                  </span>
                </span>

                <span className="env-pocket" aria-hidden="true">
                  <span className="env-pocket-left">
                    <span />
                  </span>
                  <span className="env-pocket-right">
                    <span />
                  </span>
                  <span className="env-pocket-bottom">
                    <span />
                  </span>
                </span>

                <span className="env-flap-shadow" data-env="flapShadow" aria-hidden="true">
                  <span />
                </span>

                <span className="env-flap" data-env="flap" aria-hidden="true">
                  <span className="env-flap-face env-flap-outer">
                    <span className="env-flap-shade" data-env="flapShade" />
                  </span>
                  <span className="env-flap-face env-flap-inner">
                    <span className="env-liner" />
                    <span className="env-flap-shade" data-env="flapInnerShade" />
                  </span>
                </span>

                <span className="env-seal" data-env="seal">
                  <span className="env-seal-halo" data-env="halo" />
                  <span className="env-seal-whole" data-env="sealWhole">
                    <WaxSeal />
                  </span>
                  <span className="env-seal-half env-seal-half--left" data-env="sealLeft">
                    <WaxSeal />
                  </span>
                  <span className="env-seal-half env-seal-half--right" data-env="sealRight">
                    <WaxSeal />
                  </span>
                </span>
              </span>
            </span>
          </span>
          <span className="env-ground" data-env="ground" aria-hidden="true" />
          </span>

          <span className="env-cta" data-env="cta">
            <span className="eyebrow">{labels.openInvitation}</span>
            <span className="env-cta-line" />
            <span className="env-hint">{labels.openInvitationHint}</span>
          </span>
        </button>
      </div>

      {/* The photograph that flies from the card to the page */}
      <div className="env-reveal" data-env="reveal" aria-hidden="true">
        <ResponsiveImage image={wedding.images.hero} sizes={HERO_SIZES} priority alt="" />
      </div>

      <button type="button" className="env-skip eyebrow" onClick={leave} tabIndex={state === 'opening' ? 0 : -1}>
        {labels.skipAnimation}
      </button>
    </div>
  );
}
