import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import App from './App';
import { initAnalytics } from './lib/analytics';
import './styles/index.css';

// Visit statistics in the couple's Google Sheet, when configured (published site only — see
// lib/analytics.ts).
initAnalytics();

// The story always begins with the ribbon-tied invitation, at the top of the page.
// (ScrollTrigger keeps it that way too — see animations/gsap.ts.)
if ('scrollRestoration' in history) history.scrollRestoration = 'manual';
window.scrollTo(0, 0);

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
