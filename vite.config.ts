import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type HtmlTagDescriptor, type Plugin } from 'vite';
import { generatedImages } from './src/config/images.generated.ts';
import { wedding } from './src/config/wedding.config.ts';
import { CALENDAR_FILE, calendarIcs } from './src/lib/calendar.ts';

/**
 * Absolute address of the published site with a trailing slash — the GitHub Actions workflow
 * passes SITE_URL (e.g. https://name.github.io/wedding/). Empty in local builds.
 */
const SITE_URL = (process.env.SITE_URL ?? '').replace(/\/?$/, '/').replace(/^\/$/, '');

/**
 * Fills <head> from wedding.config.ts: page title, link-preview tags (WhatsApp,
 * Messenger, iMessage…), a monogram favicon and preloads for the opening film's poster
 * and the main photograph.
 *
 * Link previews need absolute URLs: the GitHub Actions workflow passes SITE_URL
 * (e.g. https://name.github.io/wedding/). Locally it falls back to relative paths.
 */
function invitationHead(): Plugin {
  const { bride, groom, order } = wedding.couple;
  const names = order === 'bride-first' ? [bride.firstName, groom.firstName] : [groom.firstName, bride.firstName];
  const couple = `${names[0]} ${wedding.labels.and} ${names[1]}`;
  const date = new Intl.DateTimeFormat(wedding.locale, {
    timeZone: 'UTC',
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(new Date(`${wedding.date}T12:00:00Z`));
  const title = `${couple} · ${date}`;
  const description = `${wedding.messages.envelopeIntro}. ${wedding.messages.introduction}`;
  const siteUrl = SITE_URL || './';
  // Messenger, Facebook and WhatsApp keep a shared link's picture for weeks. The address
  // carries a fingerprint of the file, so a new picture is fetched as soon as it changes.
  const previewVersion = createHash('sha256')
    .update(readFileSync(new URL('./public/og-image.jpg', import.meta.url)))
    .digest('hex')
    .slice(0, 10);

  const initials = `${names[0].charAt(0)}&amp;${names[1].charAt(0)}`;
  const favicon =
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><circle cx="32" cy="32" r="30" fill="#5e6a50"/>` +
    `<circle cx="32" cy="32" r="23" fill="none" stroke="#f6f1e8" stroke-opacity=".35"/>` +
    `<text x="32" y="39" text-anchor="middle" font-family="Georgia,serif" font-style="italic" font-size="19" fill="#f6f1e8">${initials}</text></svg>`;

  const hero = generatedImages[wedding.images.hero.src];
  const heroSrcset = hero?.widths.map((w) => `./images/${wedding.images.hero.src}-${w}.avif ${w}w`).join(', ');

  /**
   * Fonts the opening invitation shows first (italic greeting, spaced-capital labels; latin-ext
   * carries the Romanian ă â î ș ț). Without a preload the browser only discovers them
   * after the script has run, and the greeting visibly swaps typeface while fading in.
   */
  const firstScreenFonts = [
    /\/cormorant-garamond-latin-wght-italic-[^/]+\.woff2$/,
    /\/cormorant-garamond-latin-ext-wght-italic-[^/]+\.woff2$/,
    /\/jost-latin-wght-normal-[^/]+\.woff2$/,
    /\/jost-latin-ext-wght-normal-[^/]+\.woff2$/,
  ];

  return {
    name: 'invitation-head',
    transformIndexHtml: {
      order: 'post',
      handler(html, ctx) {
        const meta = (attr: 'name' | 'property', key: string, content: string): HtmlTagDescriptor => ({
          tag: 'meta',
          attrs: { [attr]: key, content },
          injectTo: 'head',
        });
        const tags: HtmlTagDescriptor[] = [
          meta('name', 'description', description),
          meta('property', 'og:type', 'website'),
          meta('property', 'og:locale', wedding.locale.replace('-', '_')),
          meta('property', 'og:title', couple),
          meta('property', 'og:description', `${date} — ${wedding.messages.envelopeIntro}`),
          meta('property', 'og:image', `${siteUrl}og-image.jpg?v=${previewVersion}`),
          meta('property', 'og:image:type', 'image/jpeg'),
          meta('property', 'og:image:width', '1200'),
          meta('property', 'og:image:height', '630'),
          meta('property', 'og:image:alt', wedding.images.linkPreviewAlt),
          meta('name', 'twitter:card', 'summary_large_image'),
          {
            tag: 'link',
            attrs: { rel: 'icon', type: 'image/svg+xml', href: `data:image/svg+xml,${encodeURIComponent(favicon)}` },
            injectTo: 'head',
          },
        ];
        if (siteUrl.startsWith('http')) tags.push(meta('property', 'og:url', siteUrl));
        // Fonts are only known after bundling (hashed names), so this runs in builds only.
        for (const fileName of Object.keys(ctx.bundle ?? {})) {
          if (!firstScreenFonts.some((pattern) => pattern.test(`/${fileName}`))) continue;
          tags.push({
            tag: 'link',
            attrs: { rel: 'preload', as: 'font', type: 'font/woff2', href: `./${fileName}`, crossorigin: '' },
            injectTo: 'head',
          });
        }
        // The opening film's first frame is the first thing on screen.
        tags.push({
          tag: 'link',
          attrs: {
            rel: 'preload',
            as: 'image',
            type: 'image/webp',
            href: './video/champagne-ribbon-opening-poster.webp',
            fetchpriority: 'high',
          },
          injectTo: 'head',
        });
        if (heroSrcset) {
          tags.push({
            tag: 'link',
            attrs: {
              rel: 'preload',
              as: 'image',
              type: 'image/avif',
              imagesrcset: heroSrcset,
              imagesizes: '(max-aspect-ratio: 1764/1000) 176.4vh, 100vw', // = HERO_SIZES (src/lib/images.ts)
              fetchpriority: 'high',
            },
            injectTo: 'head',
          });
        }
        const escapeHtml = (text: string) =>
          text.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
        return {
          html: html
            .replace('%INVITATION_TITLE%', escapeHtml(title))
            .replace('%INVITATION_NOSCRIPT%', escapeHtml(wedding.messages.noScript))
            .replace('<html lang="en">', `<html lang="${wedding.locale.split('-')[0]}">`),
          tags,
        };
      },
    },
  };
}

/**
 * Publishes the wedding as a calendar file (src/lib/calendar.ts) next to index.html, served as
 * text/calendar — the form iPhone, iPad and Mac open straight in Calendar ("Add to Calendar").
 * The dev server builds it on every request, so edits to wedding.config.ts show at once.
 */
function calendarFile(): Plugin {
  const ics = () => calendarIcs({ siteUrl: SITE_URL || undefined });
  return {
    name: 'calendar-file',
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        if (req.url?.split('?')[0] !== `/${CALENDAR_FILE}`) return next();
        res.setHeader('Content-Type', 'text/calendar; charset=utf-8');
        res.end(ics());
      });
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: CALENDAR_FILE, source: ics() });
    },
  };
}

// https://vite.dev/config/
export default defineConfig({
  // Relative base: works on https://<user>.github.io/<repo>/, a custom domain, or any sub-folder.
  base: './',
  plugins: [react(), tailwindcss(), invitationHead(), calendarFile()],
  build: {
    target: 'es2022',
    assetsInlineLimit: 2048,
  },
});
