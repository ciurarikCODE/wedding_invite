import { wedding } from '../../config/wedding.config';
import { toggleMusic, useMusic } from '../../lib/music';

/**
 * The music button, always in the top corner (also over the opening scene): a small ivory disc
 * with a gold hairline rim. While the music plays, four fine bars sway slowly; when it is off,
 * a musical note, crossed out. Styles: `.music-toggle` in index.css.
 */
export function MusicToggle() {
  const { available, on } = useMusic();
  const { labels } = wedding;
  if (!available) return null;

  return (
    <button
      type="button"
      data-music-toggle
      data-on={on}
      className="music-toggle"
      aria-label={labels.music}
      aria-pressed={on}
      title={on ? labels.musicTurnOff : labels.musicTurnOn}
      onClick={toggleMusic}
    >
      <span className="music-bars" aria-hidden="true">
        <span />
        <span />
        <span />
        <span />
      </span>
      <svg className="music-note" viewBox="0 0 24 24" aria-hidden="true">
        <ellipse cx="9.2" cy="16.6" rx="2.9" ry="2.15" transform="rotate(-22 9.2 16.6)" fill="currentColor" />
        <path d="M11.9 15.9V5.2c.3 1.9 1.6 2.9 3 3.7 1.3.8 2.2 2 1.7 3.9" fill="none" stroke="currentColor" strokeWidth="1.25" strokeLinecap="round" strokeLinejoin="round" />
        <path className="music-note-slash" d="M5 5.5 19 19.5" fill="none" stroke="currentColor" strokeWidth="1.15" strokeLinecap="round" />
      </svg>
    </button>
  );
}
