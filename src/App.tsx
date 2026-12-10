import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from './animations/gsap';
import { Envelope } from './components/Envelope/Envelope';
import { SectionTransition } from './components/SectionTransition/SectionTransition';
import { wedding } from './config/wedding.config';
import { Church } from './sections/Church/Church';
import { FinalMessage } from './sections/FinalMessage/FinalMessage';
import { Introduction, Story } from './sections/Introduction/Introduction';
import { Reception } from './sections/Reception/Reception';
import { WeddingDate } from './sections/WeddingDate/WeddingDate';

export default function App() {
  const heroMediaRef = useRef<HTMLDivElement>(null);
  /** The page photograph is visible and the page can be scrolled. */
  const [revealed, setRevealed] = useState(false);
  /** The envelope scene is still on screen (it fades out after the reveal). */
  const [sceneMounted, setSceneMounted] = useState(true);

  // No scrolling behind the envelope; the scrollbar gutter is reserved so nothing shifts.
  useEffect(() => {
    document.documentElement.classList.toggle('is-locked', !revealed);
  }, [revealed]);

  useEffect(() => {
    if (sceneMounted) return;
    document.getElementById('intro-title')?.focus({ preventScroll: true });
    ScrollTrigger.refresh();
  }, [sceneMounted]);

  const handleReveal = useCallback(() => setRevealed(true), []);
  const handleDone = useCallback(() => setSceneMounted(false), []);

  return (
    <>
      {sceneMounted && <Envelope heroMediaRef={heroMediaRef} onReveal={handleReveal} onDone={handleDone} />}

      <main inert={!revealed}>
        <Introduction mediaRef={heroMediaRef} revealed={revealed} />
        <Story />
        <WeddingDate />
        <SectionTransition text={wedding.messages.ceremonyInterlude} tone="light" />
        <Church />
        <SectionTransition text={wedding.messages.receptionInterlude} tone="dark" />
        <Reception />
        <FinalMessage />
      </main>
    </>
  );
}
