import { type RefObject, useEffect, useEffectEvent, useMemo, useRef, useState } from 'react';
import { gsap, prefersReducedMotion, useGSAP } from '../../animations/gsap';
import {
  afterFilmTimeline,
  cardFallbackEntrance,
  entrance,
  fadeTableGutter,
  filmEntrance,
  getInvitationParts,
  type OpeningCallbacks,
  openingTimeline,
  settle,
  setupInvitation,
} from '../../animations/invitation';
import { wedding } from '../../config/wedding.config';
import { HERO_SIZES, OPENING_FILM } from '../../lib/images';
import { coupleInitials, coupleTitle, guestGreeting, weddingDate } from '../../lib/wedding';
import { OliveSprig } from '../OliveSprig/OliveSprig';
import { ResponsiveImage } from '../ResponsiveImage/ResponsiveImage';
import { playFilmOnce } from './film';
import { RibbonKnot, RibbonLoop, RibbonTail } from './RibbonParts';

/**
 * Ignore "skip" gestures for a moment after opening, so a double-tap — or a second tap
 * while the knot is only starting to loosen — doesn't skip the show.
 */
const SKIP_GUARD_MS = 1200;

/**
 * idle       tied with the ribbon, waiting for the first tap
 * opening    the master timeline is playing (can be skipped)
 * completed  the first page is revealed; the scene is fading away
 */
type OpeningState = 'idle' | 'opening' | 'completed';

/**
 * film  the opening scene is the ribbon film (an envelope whose bow comes undone)
 * card  fallback when the film cannot load: the drawn invitation, tied with its own ribbon
 */
type OpeningMode = 'film' | 'card';

interface RibbonInvitationProps {
  /** The first page's photo frame — it dissolves in as the invitation gives way. */
  heroMediaRef: RefObject<HTMLElement | null>;
  /** The first page can appear (names, countdown) and becomes interactive. */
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
 * The envelope of the film, continued in 3D after its last frame (see invitation.css,
 * "The envelope opens"): its flap — the filmed one, outside and inside — over the paper it
 * covers, and the film's last frame itself, in case the film stops before reaching it.
 */
function FilmEnvelope() {
  return (
    <>
      <span className="inv-film-video env-film-end" data-inv="filmEnd" />
      <span className="env-cam" data-inv="envelope">
        <span className="env-plane">
          <span className="env-tex env-under" />
          <span className="env-tex env-under env-under--margin" data-inv="under" />
          <span className="env-hinge-shade" data-inv="hingeShade" />
          <span className="env-tex env-flap" data-inv="flap">
            <span className="env-face env-face--out">
              <span className="env-paper" />
              <span className="env-shade" data-inv="flapShade" />
            </span>
            <span className="env-face env-face--in">
              <span className="env-paper" />
              <span className="env-crease" />
              <span className="env-shade" data-inv="flapInsideShade" />
            </span>
          </span>
        </span>
      </span>
    </>
  );
}

/**
 * Opening scene. By default it is a short film: an ivory envelope tied with champagne
 * satin, on a dark table. The first tap plays it once — the bow comes undone — then the
 * same envelope opens: its flap lifts, the couple's photograph slides out, rises from the
 * table and settles on the first page's photograph, while the table gives way to the
 * ivory paper of the page.
 * If the film cannot be loaded, the drawn invitation (with its own ribbon) takes its place.
 */
export function RibbonInvitation({ heroMediaRef, onReveal, onDone }: RibbonInvitationProps) {
  const sceneRef = useRef<HTMLDivElement>(null);
  const videoRef = useRef<HTMLVideoElement>(null);
  const [state, setState] = useState<OpeningState>('idle');
  const stateRef = useRef<OpeningState>('idle');
  const [mode, setMode] = useState<OpeningMode>('film');
  const modeRef = useRef<OpeningMode>('film');
  const openedAt = useRef(0);
  const appearing = useRef<gsap.core.Animation | null>(null);
  const master = useRef<gsap.core.Timeline | null>(null);
  /** Stops listening to the film (skip / unmount). */
  const stopFilm = useRef<(() => void) | null>(null);
  const greeting = useMemo(() => guestGreeting(), []);
  // With reduced motion the film is never played, so it is not downloaded either (the poster stays).
  const filmPreload = useMemo(() => (prefersReducedMotion() ? 'none' : 'auto'), []);
  const { images, labels } = wedding;

  // React renders only on state / mode changes; GSAP drives every frame.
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
      appearing.current = p.film ? filmEntrance(p, p.film) : entrance(p);
    },
    { scope: sceneRef },
  );

  /** The film failed before the first tap: show the drawn invitation instead. */
  function switchToDrawnInvitation() {
    if (modeRef.current === 'card') return;
    modeRef.current = 'card';
    appearing.current?.progress(1).kill();
    appearing.current = null;
    setMode('card');
  }

  // Once the film is gone from the page, the card (hidden while the film was there) appears,
  // on the paper — the table's colour leaves the scrollbar gutter.
  useEffect(() => {
    if (mode !== 'card') return;
    context.add(() => {
      fadeTableGutter({ duration: 0 });
      const p = getInvitationParts(sceneRef.current!);
      if (prefersReducedMotion()) gsap.set([p.card, p.ground], { opacity: 1 });
      else appearing.current = cardFallbackEntrance(p);
    });
  }, [mode, context]);

  useEffect(() => () => stopFilm.current?.(), []);

  const callbacks: OpeningCallbacks = {
    target: () => heroMediaRef.current,
    onReveal: reveal,
    onComplete: onDone,
  };

  function reveal() {
    go('completed');
    onReveal();
  }

  /** Crossfade straight to the page — for skipping and reduced motion. */
  function leave() {
    if (stateRef.current === 'completed') return;
    stopFilm.current?.();
    stopFilm.current = null;
    videoRef.current?.pause();
    master.current?.kill();
    appearing.current?.kill();
    reveal();
    const duration = prefersReducedMotion() ? 0.6 : 0.5;
    context.add(() => {
      // The page photograph may have been caught half-way through its dissolve.
      const photo = heroMediaRef.current;
      if (photo) gsap.to(photo, { opacity: 1, scale: 1, duration, ease: 'power1.out', clearProps: 'transform' });
      if (modeRef.current === 'film') fadeTableGutter({ duration, ease: 'power1.out' });
      gsap.to(sceneRef.current, { opacity: 0, duration, ease: 'power1.out', onComplete: onDone });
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
    // Finish the entrance instantly before the opening takes over.
    appearing.current?.progress(1).kill();
    appearing.current = null;
    const video = videoRef.current;

    if (modeRef.current === 'film' && video) {
      // The film plays once, started right here — inside the tap — so no browser blocks it.
      // When it ends (or if it cannot go on) the envelope opens.
      context.add(() => {
        master.current = settle(getInvitationParts(sceneRef.current!));
      });
      stopFilm.current = playFilmOnce(
        video,
        (outcome) => {
          stopFilm.current = null;
          if (stateRef.current !== 'opening') return;
          context.add(() => {
            const p = getInvitationParts(sceneRef.current!);
            if (p.film && p.envelope) {
              master.current = afterFilmTimeline(p, p.film, p.envelope, outcome === 'ended', callbacks);
            } else leave();
          });
        },
        // The envelope continues from the film's very last frame.
        { tail: 0 },
      );
      return;
    }

    context.add(() => {
      master.current = openingTimeline(getInvitationParts(sceneRef.current!), callbacks);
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
      data-mode={mode}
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
            {mode === 'film' && (
              <span className="inv-film" data-inv="film">
                <video
                  ref={videoRef}
                  className="inv-film-video"
                  src={OPENING_FILM.src}
                  poster={OPENING_FILM.poster}
                  width={OPENING_FILM.width}
                  height={OPENING_FILM.height}
                  muted
                  playsInline
                  preload={filmPreload}
                  disablePictureInPicture
                  disableRemotePlayback
                  onError={() => {
                    if (stateRef.current === 'idle') switchToDrawnInvitation();
                  }}
                />
                <FilmEnvelope />
              </span>
            )}
            {mode === 'film' && (
              // The photograph inside the envelope: drawn over the film's frame (the same
              // box and camera), but not part of it, so it stays when the table fades.
              <span className="env-flight" data-inv="flight">
                <span className="env-cam">
                  <span className="env-print" data-inv="print">
                    <span className="env-print-photo">
                      <ResponsiveImage image={images.hero} sizes={HERO_SIZES} priority alt="" />
                    </span>
                    <span className="env-print-date">{weddingDate.numeric}</span>
                  </span>
                </span>
              </span>
            )}
            <span className="inv-object">
              <span className="inv-ground" data-inv="ground" />
              <span className="inv-card" data-inv="card">
                <span className="invitation">
                  {/* Inside page: the couple's photograph, printed with a paper margin */}
                  <span className="inv-inside">
                    <span className="inv-inside-paper" data-inv="insidePaper" />
                    <span className="inv-photo" data-inv="photo">
                      <ResponsiveImage image={images.hero} sizes={HERO_SIZES} priority alt="" />
                    </span>
                    <span className="inv-inside-caption" data-inv="caption">
                      {weddingDate.numeric}
                    </span>
                    <span className="inv-inside-shade" data-inv="insideShade" />
                  </span>

                  <Half side="left" />
                  <Half side="right" />

                  {/* The ribbon: one group that falls as a whole; its parts only move to untie the bow */}
                  <span className="ribbon" data-inv="ribbon">
                    <span className="ribbon-bands">
                      <span className="ribbon-band ribbon-band--left" data-inv="bandLeft" />
                      <span className="ribbon-band ribbon-band--right" data-inv="bandRight" />
                    </span>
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

          <span className="inv-cta" data-inv="cta" aria-hidden="true">
            <span className="eyebrow">{labels.openInvitation}</span>
            <span className="inv-cta-line" />
            <span className="inv-hint">{labels.openInvitationHint}</span>
          </span>
        </button>
      </div>

      <button
        type="button"
        className="inv-skip eyebrow"
        data-inv="skip"
        onClick={leave}
        tabIndex={state === 'opening' ? 0 : -1}
      >
        {labels.skipAnimation}
      </button>
    </div>
  );
}
