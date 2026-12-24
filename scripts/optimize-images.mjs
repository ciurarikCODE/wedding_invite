/**
 * Image pipeline — run with `npm run images` after adding or replacing photos.
 *
 *   photos/<folder>/<name>.(jpg|jpeg|png|webp|tif)   ← source photographs (originals)
 *        ↓
 *   public/images/<folder>/<name>-<width>.avif|webp  ← responsive, optimised variants
 *   src/config/images.generated.ts                    ← manifest (sizes, aspect ratio, blur placeholder)
 *   public/og-image.jpg                               ← 1200×630 link preview (WhatsApp, Messenger…)
 *
 * Reference images in `src/config/wedding.config.ts` by "<folder>/<name>", e.g. "couple/hero".
 * The photographs are only resized and re-encoded: colours and content are preserved.
 */
import sharp from 'sharp';
import { mkdir, readdir, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';

const ROOT = path.resolve(import.meta.dirname, '..');
const SRC_DIR = path.join(ROOT, 'photos');
const OUT_DIR = path.join(ROOT, 'public', 'images');
const MANIFEST = path.join(ROOT, 'src', 'config', 'images.generated.ts');
const OG_IMAGE = path.join(ROOT, 'public', 'og-image.jpg');
/**
 * The link preview (WhatsApp, Messenger, Facebook…) is the ribbon-tied envelope — the opening
 * film's first frame — so the photographs stay a surprise until the invitation is opened.
 */
const OG_SOURCE = path.join(ROOT, 'public', 'video', 'champagne-ribbon-opening-poster.webp');
const OG_SIZE = { width: 1200, height: 630 };

// The largest sizes matter for the main photograph: on a phone only about a quarter of its
// width fills the screen (HERO_SIZES), so phones ask for ~3× the screen's width. They are
// made only from sources at least that wide.
const WIDTHS = [480, 828, 1200, 1600, 2000, 2600, 3200];
/**
 * Photographs never shown large stop sooner. The closing photograph sits in an arch at most
 * 27rem wide (phones: 80vw at 3× density, plus its slow 1.12 scroll zoom) — 1600 px is plenty.
 */
const MAX_WIDTH = { 'couple/embrace': 1600 };
const ENCODERS = {
  avif: (img) => img.avif({ quality: 52, effort: 6, chromaSubsampling: '4:2:0' }),
  webp: (img) => img.webp({ quality: 78, effort: 5, smartSubsample: true }),
};
const SOURCE_EXT = /\.(jpe?g|png|webp|tiff?)$/i;
const force = process.argv.includes('--force');

async function* walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) yield* walk(full);
    else if (SOURCE_EXT.test(entry.name)) yield full;
  }
}

async function isFresh(output, sourceMtime) {
  try {
    return (await stat(output)).mtimeMs >= sourceMtime;
  } catch {
    return false;
  }
}

const manifest = {};
let written = 0;

for await (const file of walk(SRC_DIR)) {
  const rel = path.relative(SRC_DIR, file).replace(/\\/g, '/');
  const key = rel.replace(SOURCE_EXT, '');
  const sourceMtime = (await stat(file)).mtimeMs;

  // .rotate() bakes EXIF orientation into the pixels so every browser shows it upright.
  const base = sharp(file).rotate();
  const { width: rawW, height: rawH, orientation } = await base.metadata();
  const [width, height] = orientation && orientation >= 5 ? [rawH, rawW] : [rawW, rawH];

  // Every size below the largest one, which is the photograph's own width or the largest size.
  const largest = Math.min(width, MAX_WIDTH[key] ?? WIDTHS.at(-1));
  const widths = [...WIDTHS.filter((w) => w < largest), largest];

  await mkdir(path.join(OUT_DIR, path.dirname(key)), { recursive: true });

  for (const w of widths) {
    for (const [format, encode] of Object.entries(ENCODERS)) {
      const out = path.join(OUT_DIR, `${key}-${w}.${format}`);
      if (!force && (await isFresh(out, sourceMtime))) continue;
      await encode(base.clone().resize({ width: w, withoutEnlargement: true })).toFile(out);
      written++;
    }
  }

  // Tiny blurred preview, inlined as a data URI, shown while the real photo loads.
  const lqip = await base.clone().resize({ width: 20 }).blur(1.2).webp({ quality: 40 }).toBuffer();

  manifest[key] = {
    // The largest variant's size (sources wider than the largest size are scaled down).
    width: largest,
    height: Math.round((height * largest) / width),
    widths,
    placeholder: `data:image/webp;base64,${lqip.toString('base64')}`,
  };
  console.log(`✓ ${key.padEnd(24)} ${width}×${height}  →  ${widths.join(', ')}`);
}

// Link preview: the frame is scaled to the preview's height and, being narrower than 1.91 : 1,
// its plain paper edges are mirrored out to the full width — nothing of the envelope is cropped.
{
  const scaled = await sharp(OG_SOURCE).resize({ height: OG_SIZE.height }).toBuffer({ resolveWithObject: true });
  const spare = OG_SIZE.width - scaled.info.width;
  const preview =
    spare >= 0
      ? sharp(scaled.data).extend({ left: Math.floor(spare / 2), right: Math.ceil(spare / 2), extendWith: 'mirror' })
      : sharp(scaled.data).resize(OG_SIZE.width, OG_SIZE.height, { fit: 'cover' });
  await preview.jpeg({ quality: 86, mozjpeg: true }).toFile(OG_IMAGE);
  console.log(`✓ og-image.jpg            ${OG_SIZE.width}×${OG_SIZE.height}  (${path.relative(ROOT, OG_SOURCE).replace(/\\/g, '/')})`);
}

const header = `// AUTO-GENERATED by scripts/optimize-images.mjs — do not edit by hand.
// Run \`npm run images\` after adding or replacing photos in /photos.

export interface GeneratedImage {
  /** Intrinsic size of the largest variant. */
  width: number;
  height: number;
  /** Available widths; files live at public/images/<key>-<width>.(avif|webp). */
  widths: number[];
  /** Blurred low-quality preview (data URI). */
  placeholder: string;
}

export const generatedImages: Record<string, GeneratedImage> = `;

await writeFile(MANIFEST, `${header}${JSON.stringify(manifest, null, 2)};\n`);
console.log(`\n${Object.keys(manifest).length} images, ${written} files written → public/images`);
