import { Fragment, useState } from 'react';
import { wedding } from '../../config/wedding.config';
import { useCountdown } from '../../hooks/useCountdown';
import { countdownTarget, coupleTitle } from '../../lib/wedding';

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

export function Countdown() {
  const { days, hours, minutes, seconds, done } = useCountdown(countdownTarget);
  const { labels, messages } = wedding;

  if (done) {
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
      className="flex items-stretch justify-center lg:justify-start"
    >
      {units.map((unit, i) => (
        <Fragment key={unit.label}>
          {i > 0 && <span aria-hidden="true" className="hairline-v mx-[clamp(0.6rem,3.2vw,1.75rem)] text-gold" />}
          <div className="flex min-w-[3.6rem] flex-col items-center">
            <span className="display tabular text-[clamp(2.5rem,10.5vw,4.25rem)] text-ink">
              <Digits value={unit.value} />
            </span>
            <span className="eyebrow mt-2 text-[0.6rem] text-ink-soft sm:text-[0.6875rem]">{unit.label}</span>
          </div>
        </Fragment>
      ))}
    </div>
  );
}
