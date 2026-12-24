import type { CSSProperties, ImgHTMLAttributes } from 'react';
import type { ImageRef } from '../../config/wedding.config';
import { resolveImage } from '../../lib/images';

interface ResponsiveImageProps extends Omit<ImgHTMLAttributes<HTMLImageElement>, 'src' | 'srcSet' | 'alt' | 'sizes'> {
  image: ImageRef;
  /** Rendered width hint for the browser, e.g. "(min-width: 1024px) 50vw, 100vw". */
  sizes: string;
  /** Above-the-fold image: load eagerly with high priority. */
  priority?: boolean;
  /** Override the alt text (use "" for purely decorative duplicates). */
  alt?: string;
}

/**
 * <picture> with AVIF + WebP sources at several widths, intrinsic dimensions
 * (no layout shift) and a tiny blurred placeholder while the photo loads.
 */
export function ResponsiveImage({ image, sizes, priority = false, alt, style, ...rest }: ResponsiveImageProps) {
  const { meta, src, srcSet } = resolveImage(image.src);
  const position = image.position ?? '50% 50%';

  const imgStyle: CSSProperties = {
    objectPosition: position,
    // Closer framing without touching the original: enlarged towards the same focus point,
    // cut by the frame (which must clip its overflow).
    ...(image.zoom && image.zoom !== 1 && { scale: String(image.zoom), transformOrigin: position }),
    ...(meta?.placeholder && {
      backgroundImage: `url("${meta.placeholder}")`,
      backgroundSize: 'cover',
      backgroundPosition: position,
    }),
    ...style,
  };

  return (
    <picture className="contents">
      {srcSet.avif && <source type="image/avif" srcSet={srcSet.avif} sizes={sizes} />}
      {srcSet.webp && <source type="image/webp" srcSet={srcSet.webp} sizes={sizes} />}
      <img
        src={src}
        alt={alt ?? image.alt}
        width={meta?.width}
        height={meta?.height}
        loading={priority ? 'eager' : 'lazy'}
        decoding="async"
        fetchPriority={priority ? 'high' : 'auto'}
        draggable={false}
        style={imgStyle}
        {...rest}
      />
    </picture>
  );
}
