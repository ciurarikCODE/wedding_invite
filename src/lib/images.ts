import { generatedImages, type GeneratedImage } from '../config/images.generated';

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
