/**
 * Background music — one audio element for the whole invitation (wedding.config.ts → `music`).
 *
 *   beginMusic()   the invitation is being opened — called inside the guest's tap, the moment
 *                  browsers first allow a page to make sound
 *   toggleMusic()  the music button
 *   useMusic()     what the button shows
 *
 * The music fades in and out where a page may set the volume (Android, computers; iOS always
 * plays at full level, so there it simply starts and stops). The background level is set in the
 * file itself (−30 LUFS, see README), so it is the same on every phone.
 * It pauses while the page is hidden (another app, locked screen) and resumes on return.
 * A guest who turns it off keeps it off, on later visits too (remembered in this browser).
 */
import { useSyncExternalStore } from 'react';
import { gsap } from '../animations/gsap';
import { wedding } from '../config/wedding.config';
import { EVENTS, track } from './analytics';
import { coupleTitle } from './wedding';

export interface MusicState {
  /** There is music, and it has not failed to load. */
  available: boolean;
  /** Playing, or about to (the button shows it playing). */
  on: boolean;
}

const config = wedding.music;
const STORAGE_KEY = 'invitation-music';
const FADE_IN = 3;
const FADE_OUT = 0.6;

let state: MusicState = { available: Boolean(config), on: false };
const listeners = new Set<() => void>();

function update(patch: Partial<MusicState>) {
  state = { ...state, ...patch };
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export const useMusic = () => useSyncExternalStore(subscribe, () => state);

// ── The guest's choice ──────────────────────────────────────────────────────

function storedChoice(): boolean {
  try {
    return localStorage.getItem(STORAGE_KEY) !== 'off';
  } catch {
    return true;
  }
}

/** False once the guest turned the music off (or paused it from the lock screen). */
let wanted = storedChoice();

function remember(choice: boolean) {
  wanted = choice;
  try {
    if (choice) localStorage.removeItem(STORAGE_KEY);
    else localStorage.setItem(STORAGE_KEY, 'off');
  } catch {
    // Private mode / blocked storage: the choice lasts for this visit only.
  }
}

// ── Playback ────────────────────────────────────────────────────────────────

/** iOS ignores `volume` (it stays 1): there the music starts and stops without a fade. */
const canFade = (() => {
  try {
    const probe = document.createElement('audio');
    probe.volume = 0.5;
    return probe.volume === 0.5;
  } catch {
    return false;
  }
})();

let audio: HTMLAudioElement | null = null;
let fade: gsap.core.Tween | null = null;
/** Set just before pausing here — any other pause comes from outside (lock screen, headphones, a call). */
let pausingHere = false;
/** Paused because the page was hidden: resume when the guest comes back. */
let resumeOnReturn = false;
let disarmRetry: (() => void) | null = null;

/** Created on first use: the file downloads only once the music is meant to play. */
function element(src: string): HTMLAudioElement {
  if (audio) return audio;
  const el = new Audio(`./${src}`);
  el.loop = true;
  el.addEventListener('play', () => update({ on: true }));
  el.addEventListener('pause', () => {
    if (pausingHere) {
      pausingHere = false;
      return;
    }
    wanted = false;
    update({ on: false });
  });
  el.addEventListener('error', () => {
    fade?.kill();
    update({ available: false, on: false });
  });
  if ('mediaSession' in navigator && config) {
    // The phone's media controls name the piece instead of showing the page's address.
    navigator.mediaSession.metadata = new MediaMetadata({
      title: config.title,
      artist: config.artist,
      album: coupleTitle,
    });
  }
  audio = el;
  return el;
}

function play() {
  if (!config || !state.available) return;
  const el = element(config.src);
  fade?.kill();
  if (canFade && el.paused) el.volume = 0;
  update({ on: true });
  el.play().then(
    () => {
      disarmRetry?.();
      if (canFade) fade = gsap.to(el, { volume: 1, duration: FADE_IN, ease: 'sine.in' });
    },
    (error: DOMException) => {
      if (!el.paused) return;
      update({ on: false });
      // The invitation was opened by a swipe or the mouse wheel, which browsers don't count
      // as permission to play: start with the guest's next touch, click or key instead.
      if (error.name === 'NotAllowedError') armRetry();
    },
  );
}

function pause({ fadeOut = true } = {}) {
  const el = audio;
  if (!el) return;
  fade?.kill();
  update({ on: false });
  const stop = () => {
    if (el.paused) return;
    pausingHere = true;
    el.pause();
  };
  if (canFade && fadeOut && !el.paused) {
    fade = gsap.to(el, { volume: 0, duration: FADE_OUT, ease: 'sine.out', onComplete: stop });
  } else stop();
}

function armRetry() {
  if (disarmRetry) return;
  const events = ['pointerup', 'touchend', 'keydown', 'click'] as const;
  const retry = (event: Event) => {
    // A tap on the music button is the button's business (it would start, then stop again).
    if (event.target instanceof Element && event.target.closest('[data-music-toggle]')) return;
    disarmRetry?.();
    if (wanted && !state.on) play();
  };
  for (const type of events) window.addEventListener(type, retry, true);
  disarmRetry = () => {
    for (const type of events) window.removeEventListener(type, retry, true);
    disarmRetry = null;
  };
}

if (config) {
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) {
      if (state.on) {
        resumeOnReturn = true;
        pause({ fadeOut: false });
      }
    } else if (resumeOnReturn) {
      resumeOnReturn = false;
      if (wanted) play();
    }
  });

  if ('mediaSession' in navigator) {
    navigator.mediaSession.setActionHandler('play', () => {
      wanted = true;
      play();
    });
    navigator.mediaSession.setActionHandler('pause', () => {
      wanted = false;
      pause();
    });
  }
}

/** The invitation is being opened: the music starts, unless the guest turned it off. */
export function beginMusic() {
  if (wanted && !state.on) play();
}

/** The music button: off, or on again. */
export function toggleMusic() {
  if (state.on) {
    remember(false);
    pause();
    track(EVENTS.musicOff);
  } else {
    remember(true);
    play();
    track(EVENTS.musicOn);
  }
}
