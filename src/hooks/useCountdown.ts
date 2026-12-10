import { useEffect, useState } from 'react';

export interface Remaining {
  days: number;
  hours: number;
  minutes: number;
  seconds: number;
  done: boolean;
  /** Timestamp of the last tick (ms). */
  now: number;
}

function remainingUntil(target: number, now: number): Remaining {
  const diff = Math.max(0, target - now);
  const s = Math.floor(diff / 1000);
  return {
    days: Math.floor(s / 86_400),
    hours: Math.floor((s % 86_400) / 3_600),
    minutes: Math.floor((s % 3_600) / 60),
    seconds: s % 60,
    done: diff === 0,
    now,
  };
}

/** Live countdown that ticks exactly on the second boundary. */
export function useCountdown(target: Date): Remaining {
  const time = target.getTime();
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    let timer = 0;
    const tick = () => {
      const current = Date.now();
      setNow(current);
      if (current < time) timer = window.setTimeout(tick, 1000 - (current % 1000) + 8);
    };
    tick();
    return () => window.clearTimeout(timer);
  }, [time]);

  return remainingUntil(time, now);
}
