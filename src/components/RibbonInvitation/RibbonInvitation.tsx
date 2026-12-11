import { type RefObject, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { gsap, prefersReducedMotion, useGSAP } from '../../animations/gsap';
import {
  entrance,
  getInvitationParts,
  idle,
  openingTimeline,
  pointerTilt,
  setupInvitation,
} from '../../animations/invitation';
import { wedding } from '../../config/wedding.config';
import { HERO_SIZES } from '../../lib/images';
import { coupleInitials, coupleTitle, guestGreeting, weddingDate } from '../../lib/wedding';
import { OliveSprig } from '../OliveSprig/OliveSprig';
import { ResponsiveImage } from '../ResponsiveImage/ResponsiveImage';
import { RibbonKnot, RibbonLoop, RibbonTail } from './RibbonParts';

/** Ignore "skip" gestures for a moment after opening, so a double-tap doesn't skip the show. */
const SKIP_GUARD_MS = 700;

/**
 * idle       tied with the ribbon, waiting for the first tap
 * opening    the master timeline is playing (can be skipped)
 * completed  the first page is revealed; the scene is fading away
 */
type OpeningState = 'idle' | 'opening' | 'completed';

interface RibbonInvitationProps {
  /** Where the photograph lands — the first page's photo frame. */
  heroMediaRef: RefObject<HTMLElement | null>;
  /** The page photo should become visible (the flying photo is exactly on top of it). */
  onReveal: () => void;
  /** The scene can be removed. */
  onDone: () => void;
}

/** The printed front of the card. Each half shows its own half of it, so the monogram parts at the fold. */
function Cover() {
  const [first, second] = coupleInitials;
  return (
    <span className="inv-cover">
      <span className="inv-cover-frame" />
      <span className="inv-monogram">
        {first}
        <span className="inv-monogram-amp">&amp;</span>
        {second}
      </span>
      <span className="inv-cover-rule" />
      <span className="inv-cover-date">{weddingDate.numeric}</span>
    </span>
  );
}

/** One half of the card: printed outside, plain paper inside, each with its own light. */
function Half({ side }: { side: 'left' | 'right' }) {
  const name = side === 'left' ? 'Left' : 'Right';
  return (
    <span className={`inv-half inv-half--${side}`} data-inv={`flap${name}`}>
      <span className="inv-face inv-face--front">
        <Cover />
        <span className="inv-shade" data-inv={`shade${name}Front`} />
      </span>
      <span className="inv-face inv-face--back">
        <span className="inv-face-frame" />
        <span className="inv-shade" data-inv={`shade${name}Back`} />
      </span>
    </span>
  );
}

/**
 * Opening scene: an ivory invitation tied with a champagne satin ribbon. The first tap
 * unties the bow, the card opens like a book, and the couple's photograph inside grows
 * into the first page.
 */
export function RibbonInvitation({ heroMediaRef, onReveal, onDone }: RibbonInvitationProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const [state, setState] = useState<OpeningState>('idle');
  const stateRef = useRef<OpeningState>('idle');
  const openedAt = useRef(0);
  const idling = useRef<gsap.core.Animation[]>([]);
  const master = useRef<gsap.core.Timeline | null>(null);
  const greeting = useMemo(() => guestGreeting(), []);
  const { images, labels } = wedding;

  // React renders only on state changes (3 in total); GSAP drives every frame.
  const go = (next: OpeningState) => {
    stateRef.current = next;
    setState(next);
  };

  // Everything created here — and through `context.add` in the handlers below — is
  // reverted (and its timers killed) when the scene unmounts.
  const { context } = useGSAP(
    () => {
      const p = getInvitationParts(sceneRef.current!);
      setupInvitation(p);
      if (prefersReducedMotion()) return;
      idling.current = [entrance(p), ...idle(p)];
      return pointerTilt(p);
    },
    { scope: sceneRef },
  );

  function reveal() {
    go('completed');
    onReveal();
  }

  /** Crossfade straight to the page — for skipping, reduced motion, or a missing landing place. */
  function leave() {
    if (stateRef.current === 'completed') return;
    master.current?.kill();
    idling.current.forEach((a) => a.kill());
    reveal();
    context.add(() => {
      gsap.to(sceneRef.current, {
        opacity: 0,
        duration: prefersReducedMotion() ? 0.6 : 0.5,
        ease: 'power1.out',
        onComplete: onDone,
      });
    });
  }

  function open() {
    // One opening only: later taps skip (see nudge), they never start a second timeline.
    if (stateRef.current !== 'idle') return;
    go('opening');
    openedAt.current = performance.now();
    if (prefersReducedMotion()) {
      leave();
      return;
    }
    // Finish the entrance instantly and stop idling before the opening takes over.
    idling.current.forEach((a) => a.progress(1).kill());
    idling.current = [];
    context.add(() => {
      master.current = openingTimeline(getInvitationParts(sceneRef.current!), {
        target: () => heroMediaRef.current,
        onLand: reveal,
        onNoTarget: leave,
        onComplete: onDone,
      });
    });
  }

  /** Taps / swipes / scrolls: open when idle, skip while the animation plays. */
  function nudge(isNewGesture = true) {
    if (stateRef.current === 'idle') open();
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
      className="inv-scene"
      data-state={state}
      role="dialog"
      aria-modal="true"
      aria-labelledby="inv-greeting"
      onClick={() => {
        if (stateRef.current === 'opening') nudge();
      }}
    >
      <div className="inv-backdrop" data-inv="backdrop" aria-hidden="true" />

      <div className="inv-stage">
        <p id="inv-greeting" className="inv-greeting" data-inv="greeting">
          <span className="inv-greeting-eyebrow eyebrow">{coupleTitle}</span>
          {greeting}
        </p>

        <button
          type="button"
          className="inv-button"
          onClick={open}
          aria-label={`${labels.openInvitation} — ${coupleTitle}`}
          aria-disabled={state !== 'idle'}
        >
          <span className="inv-holder" aria-hidden="true">
            <span className="inv-ground" data-inv="ground" />
            <span className="inv-float" data-inv="float">
              <span className="inv-tilt" data-inv="tilt">
                <span className="inv-camera" data-inv="camera">
                  <span className="invitation" data-inv="invitation">
                    {/* Inside page: the couple's photograph, printed with a paper margin */}
                    <span className="inv-inside">
                      <span className="inv-photo" data-inv="photo">
                        <ResponsiveImage image={images.hero} sizes={HERO_SIZES} priority alt="" />
                      </span>
                      <span className="inv-inside-caption">{weddingDate.numeric}</span>
                      <span className="inv-inside-shade" data-inv="insideShade" />
                    </span>

                    <Half side="left" />
                    <Half side="right" />

                    {/* The ribbon: independent pieces, back to front */}
                    <span className="ribbon">
                      <span className="ribbon-band ribbon-band--left" data-inv="bandLeft" />
                      <span className="ribbon-band ribbon-band--right" data-inv="bandRight" />
                      <span className="ribbon-sprig" data-inv="sprig">
                        <OliveSprig variant="filled" />
                      </span>
                      <span className="ribbon-tail ribbon-tail--left" data-inv="tailLeft">
                        <RibbonTail side="left" />
                      </span>
                      <span className="ribbon-tail ribbon-tail--right" data-inv="tailRight">
                        <RibbonTail side="right" />
                      </span>
                      <span className="ribbon-loop ribbon-loop--left" data-inv="loopLeft">
                        <RibbonLoop side="left" />
                      </span>
                      <span className="ribbon-loop ribbon-loop--right" data-inv="loopRight">
                        <RibbonLoop side="right" />
                      </span>
                      <span className="ribbon-knot" data-inv="knot">
                        <RibbonKnot />
                      </span>
                    </span>
                  </span>
                </span>
              </span>
            </span>
          </span>

          <span className="inv-cta" data-inv="cta" aria-hidden="true">
            <span className="eyebrow">{labels.openInvitation}</span>
            <span className="inv-cta-line" />
            <span className="inv-hint">{labels.openInvitationHint}</span>
          </span>
        </button>
      </div>

      {/* The photograph that flies from the invitation to the first page */}
      <div className="inv-flyer" data-inv="flyer" aria-hidden="true">
        <ResponsiveImage image={images.hero} sizes={HERO_SIZES} priority alt="" />
      </div>

      <button type="button" className="inv-skip eyebrow" onClick={leave} tabIndex={state === 'opening' ? 0 : -1}>
        {labels.skipAnimation}
      </button>
    </div>
  );
}
