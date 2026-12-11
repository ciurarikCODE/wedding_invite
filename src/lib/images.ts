import { generatedImages, type GeneratedImage } from '../config/images.generated';

/**
 * `sizes` of the main photograph. The invitation's inner photo, the photo that flies
 * to the first page and the first page itself all use it, so they share one download
 * (vite.config.ts preloads the same candidates).
 */
export const HERO_SIZES = '(min-width: 1024px) 54vw, 100vw';

/** Resolves a path inside /public against the deployment base (works under any GitHub Pages sub-path). */
export const asset = (path: string) => `${import.meta.env.BASE_URL}${path.replace(/^\//, '')}`;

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
