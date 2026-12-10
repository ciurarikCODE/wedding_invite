import { Fragment, useState } from 'react';
import { wedding } from '../../config/wedding.config';
import { useCountdown } from '../../hooks/useCountdown';
import { countdownTarget, coupleTitle, weddingDayEnd } from '../../lib/wedding';

/**
 * A single digit. When it changes, the old digit lifts away and the new one rises
 * into place (pure CSS — see `.digit-*` in styles/index.css).
 */
function Digit({ char }: { char: string }) {
  const [digit, setDigit] = useState({ current: char, previous: '', changes: 0 });
  // Remember the previous digit while rendering (React's "derived state" pattern).
  if (char !== digit.current) setDigit({ current: char, previous: digit.current, changes: digit.changes + 1 });

  const animate = digit.changes > 0;
  return (
    <span className="digit">
      {animate && (
        <span key={`out-${digit.changes}`} className="digit-out">
          {digit.previous}
        </span>
      )}
      <span key={`in-${digit.changes}`} className={animate ? 'digit-in' : undefined}>
        {digit.current}
      </span>
    </span>
  );
}

function Digits({ value }: { value: number }) {
  const chars = String(value).padStart(2, '0').split('');
  return (
    <span className="relative flex h-[1.05em] overflow-hidden" aria-hidden="true">
      {chars.map((char, i) => (
        // Keyed from the right so "100 → 99" keeps the units column in place.
        <Digit key={chars.length - i} char={char} />
      ))}
    </span>
  );
}

/** Numerals and separators share one size so the separators can be measured in em. */
const NUMERAL_SIZE = 'text-[clamp(2.75rem,11vw,4.5rem)]';

export function Countdown() {
  const { days, hours, minutes, seconds, done, now } = useCountdown(countdownTarget);
  const { labels, messages } = wedding;

  if (done) {
    // "Today is the big day" stops being true when the day is over.
    if (now >= weddingDayEnd.getTime()) return null;
    return <p className="lede text-[clamp(1.75rem,6vw,2.5rem)] text-ink">{messages.countdownDone}</p>;
  }

  const units = [
    { value: days, label: labels.days },
    { value: hours, label: labels.hours },
    { value: minutes, label: labels.minutes },
    { value: seconds, label: labels.seconds },
  ];

  return (
    <div
      role="timer"
      aria-live="off"
      aria-label={`${days} ${labels.days}, ${hours} ${labels.hours}, ${minutes} ${labels.minutes} — ${coupleTitle}`}
      className="flex items-start justify-center lg:justify-start"
    >
      {units.map((unit, i) => (
        <Fragment key={unit.label}>
          {i > 0 && (
            // A short gold hairline beside the numerals only — no boxes, no full-height rules.
            <span
              aria-hidden="true"
              className={`${NUMERAL_SIZE} mx-[clamp(0.55rem,3vw,1.6rem)] mt-[0.16em] h-[0.74em] w-px bg-gold/45`}
            />
          )}
          <div data-count-unit className="flex min-w-[3.4rem] flex-col items-center">
            <span className={`display tabular ${NUMERAL_SIZE} text-ink`}>
              <Digits value={unit.value} />
            </span>
            <span className="eyebrow mt-3 text-[0.58rem] tracking-[0.28em] text-ink-soft sm:text-[0.65rem]">
              {unit.label}
            </span>
          </div>
        </Fragment>
      ))}
    </div>
  );
}
