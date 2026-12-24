import { useCallback, useEffect, useRef, useState } from 'react';
import { ScrollTrigger } from './animations/gsap';
import { MusicToggle } from './components/MusicToggle/MusicToggle';
import { RibbonInvitation } from './components/RibbonInvitation/RibbonInvitation';
import { SectionTransition } from './components/SectionTransition/SectionTransition';
import { wedding } from './config/wedding.config';
import { EVENTS, track, trackReading } from './lib/analytics';
import { beginMusic } from './lib/music';
import { Church } from './sections/Church/Church';
import { FinalMessage } from './sections/FinalMessage/FinalMessage';
import { Introduction } from './sections/Introduction/Introduction';
import { Reception } from './sections/Reception/Reception';
import { Story } from './sections/Story/Story';

/** The section the first page's scroll indicator leads to. */
const STORY_ID = 'story';

export default function App() {
  const heroMediaRef = useRef<HTMLDivElement>(null);
  /** The first page has been handed over (names and countdown appear; the page becomes interactive). */
  const [revealed, setRevealed] = useState(false);
  /** The invitation scene is still on screen (it fades out after the reveal). */
  const [sceneMounted, setSceneMounted] = useState(true);

  // No scrolling while any part of the opening scene is on screen (the page photograph
  // dissolves in under it); the scrollbar gutter is reserved so nothing shifts.
  useEffect(() => {
    document.documentElement.classList.toggle('is-locked', sceneMounted);
  }, [sceneMounted]);

  useEffect(() => {
    if (sceneMounted) return;
    document.getElementById('intro-title')?.focus({ preventScroll: true });
    ScrollTrigger.refresh();
    // From here the guest reads on: count how far they get.
    return trackReading();
  }, [sceneMounted]);

  // Webfonts change line breaks; re-measure scroll positions once they are in.
  useEffect(() => {
    let active = true;
    document.fonts?.ready.then(() => active && ScrollTrigger.refresh());
    return () => {
      active = false;
    };
  }, []);

  /** Inside the guest's tap on the ribbon: the music starts (browsers allow it now) and the opening is counted. */
  const handleOpen = useCallback(() => {
    beginMusic();
    track(EVENTS.opened);
  }, []);
  const handleReveal = useCallback(() => setRevealed(true), []);
  const handleDone = useCallback(() => setSceneMounted(false), []);

  return (
    <>
      {sceneMounted && (
        <RibbonInvitation heroMediaRef={heroMediaRef} onOpen={handleOpen} onReveal={handleReveal} onDone={handleDone} />
      )}

      {/* Always on screen, over the opening scene too. */}
      <MusicToggle />

      {/* One continuous sheet of paper behind every light scene — no seams between sections.
          Photographs of the couple appear only on the first page and in the closing. */}
      <main className="paper" inert={!revealed}>
        <Introduction mediaRef={heroMediaRef} revealed={revealed} nextId={STORY_ID} />
        {/* The second page ends with the vow that leads straight into the church. */}
        <Story id={STORY_ID} />
        <Church />
        <SectionTransition text={wedding.messages.receptionInterlude} tone="dark" />
        <Reception />
        <FinalMessage />
      </main>
    </>
  );
}
