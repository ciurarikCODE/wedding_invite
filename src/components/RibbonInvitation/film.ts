/** How the opening film stopped: it reached its end, or it could not play on. */
export type FilmOutcome = 'ended' | 'failed';

interface PlayOnceOptions {
  /** Report "ended" this many seconds before the real end: the ribbon has settled by then. */
  tail?: number;
  /** Give up if playback has not started this long after the tap (slow network, blocked). */
  startTimeoutMs?: number;
  /** Give up if playback stops advancing for this long once started (stalled). */
  stallMs?: number;
}

/**
 * Plays the opening film once (never loops, never restarts) and calls `onDone` exactly
 * once: when the ribbon has settled near the end, or as soon as playback cannot go on
 * (refused, broken, stalled) — so the opening never waits forever. Must be called from
 * the tap handler itself, so the browser counts it as user-initiated playback.
 * Returns a function that stops listening (for skip / unmount).
 */
export function playFilmOnce(
  video: HTMLVideoElement,
  onDone: (outcome: FilmOutcome) => void,
  { tail = 0.45, startTimeoutMs = 4000, stallMs = 2500 }: PlayOnceOptions = {},
) {
  let settled = false;
  let watchdog = 0;

  const stop = () => {
    settled = true;
    window.clearTimeout(watchdog);
    video.removeEventListener('timeupdate', onProgress);
    video.removeEventListener('ended', onEnded);
    video.removeEventListener('error', onError);
  };
  const finish = (outcome: FilmOutcome) => {
    if (settled) return;
    stop();
    if (outcome === 'failed') video.pause();
    onDone(outcome);
  };
  const arm = (ms: number) => {
    window.clearTimeout(watchdog);
    watchdog = window.setTimeout(() => finish('failed'), ms);
  };

  function onProgress() {
    arm(stallMs);
    if (Number.isFinite(video.duration) && video.currentTime >= video.duration - tail) finish('ended');
  }
  function onEnded() {
    finish('ended');
  }
  function onError() {
    finish('failed');
  }

  video.addEventListener('timeupdate', onProgress);
  video.addEventListener('ended', onEnded);
  video.addEventListener('error', onError);
  arm(startTimeoutMs);
  // Muted + inline + started by a tap: allowed everywhere, including iOS Low Power Mode.
  video.muted = true;
  video.play().catch(() => finish('failed'));

  return stop;
}
