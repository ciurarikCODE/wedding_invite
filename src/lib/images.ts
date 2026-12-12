import { generatedImages, type GeneratedImage } from '../config/images.generated';

/**
 * `sizes` of the main photograph. It fills the first page in a frame with the proportions
 * of the print that comes out of the envelope (568 × 322, see index.css `.intro-photo`):
 * as wide as the screen, or 1.764 × its height on narrower screens. The print and the
 * drawn invitation's photo use it too, so all share one download (vite.config.ts preloads
 * the same candidates — keep the two in step).
 */
export const HERO_SIZES = '(max-aspect-ratio: 1764/1000) 176.4vh, 100vw';

/** Resolves a path inside /public against the deployment base (works under any GitHub Pages sub-path). */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

/**
 * The opening film: an envelope tied with champagne satin, whose bow comes undone and
 * which then opens (10 s, H.264, index at the front so it starts while still downloading). The poster is its exact
 * first frame, so nothing changes when playback starts. vite.config.ts preloads the poster.
 */
export const OPENING_FILM = {
  src: asset('video/champagne-ribbon-opening.mp4'),
  poster: asset('video/champagne-ribbon-opening-poster.webp'),
  width: 1024,
  height: 576,
} as const;

export interface ResolvedImage {
  meta?: GeneratedImage;
  /** Fallback src (largest WebP, or the raw path if the image was never processed). */
  src: string;
  srcSet: { avif?: string; webp?: string };
}

export function resolveImage(key: string): ResolvedImage {
  const meta = generatedImages[key];
  if (!meta) {
    if (import.meta.env.DEV) {
      console.warn(`[images] "${key}" is not in images.generated.ts — run \`npm run images\`.`);
    }
    return { src: asset(`images/${key}`), srcSet: {} };
  }
  const set = (format: 'avif' | 'webp') =>
    meta.widths.map((w) => `${asset(`images/${key}-${w}.${format}`)} ${w}w`).join(', ');
  const largest = meta.widths.at(-1) ?? meta.width;
  return {
    meta,
    src: asset(`images/${key}-${largest}.webp`),
    srcSet: { avif: set('avif'), webp: set('webp') },
  };
}
