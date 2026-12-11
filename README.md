# Wedding Invitation

An interactive, cinematic digital wedding invitation: a static React site deployed to GitHub Pages.

Guests open a link (usually from WhatsApp) and find an ivory envelope tied with a champagne satin ribbon, lying on a dark table. The first tap plays a short film once: the bow comes undone and the ribbon settles on the envelope. Then the same envelope opens: its flap lifts, and the couple's photograph slides out of it, rises from the table and settles where the first page's photograph is, while the table gives way to the ivory paper of the page. The photograph dissolves into the first page: photo, names, date and a live countdown, with a quiet scroll indicator. From there the page scrolls as one continuous story: a short editorial page (words only), the church, the reception, and a closing page with the couple's monogram seal.

If the film cannot load, the drawn invitation is used instead: an ivory card tied with its own ribbon, which unties (the knot relaxes, one loop and then the other is drawn back into it, the ends ease apart and the ribbon falls away in one piece) before the card opens like a book and its photograph dissolves into the first page.

Photographs of the couple appear only at the beginning (the invitation and the first page) and in the closing.

## Quick start

```bash
npm install
npm run dev        # http://localhost:5173
npm run build      # type-check + production build → dist/
npm run preview    # serve the production build
```

Requires Node.js 22.12 or newer.

## Make it yours: one file

Every detail lives in **[`src/config/wedding.config.ts`](src/config/wedding.config.ts)**:

| What | Field |
| --- | --- |
| Names, which name comes first | `couple` |
| Wedding date, time zone offset | `date`, `utcOffset` |
| Church: name, time, address, map pin, note | `ceremony` |
| Restaurant: name, time, address, map pin, parking | `reception` |
| Photographs and their crop focus | `images`, `ceremony.image`, `reception.image` |
| All texts (intro, closing, interludes…) | `messages` |
| Interface labels (Days, Hours, Open invitation…) | `labels` |
| Language / date format | `locale` (e.g. `"ro-RO"`) |

Lines marked `TODO` are placeholders and must be replaced before the link is sent.

### Map buttons

Each venue gets a universal Google Maps link. It opens the Google Maps **app** on Android and iOS when installed, and the browser otherwise. For an exact pin, set `maps.coordinates` (in Google Maps, right-click the venue and click the coordinates to copy them). Alternatively, paste a shared link into `maps.url`, or add a `maps.placeId`.

### Time zone

`utcOffset` is the offset at the wedding location **on the wedding day**. Romania is `+03:00` in summer and `+02:00` in winter. This keeps the countdown exact for guests abroad.

### Translating

Set `locale` to the language (dates are formatted automatically, e.g. `"ro-RO"` gives "sâmbătă, 12 iunie 2027") and translate `messages` and `labels`.

## Photographs

Source photos live in **`photos/<folder>/<name>.jpg`**. Run:

```bash
npm run images
```

This creates responsive AVIF and WebP versions in `public/images/`, a typed manifest with sizes and blur placeholders (`src/config/images.generated.ts`), and `public/og-image.jpg`, the preview picture shown when the link is shared. Reference a photo in the config as `"<folder>/<name>"`, e.g. `"church/church"`.

Photos are only resized and re-encoded. Colours and content are never altered. Use `position` (CSS `object-position`, e.g. `"50% 35%"`) to keep faces in frame when a photo is cropped.

| File | Used for |
| --- | --- |
| `photos/couple/hero.jpg` | Inside the ribbon-tied invitation + first page + link preview |
| `photos/couple/embrace.jpg` | Closing page |
| `photos/church/church.jpg` | Religious ceremony (**placeholder**) |
| `photos/restaurant/restaurant.jpg` | Reception |

Couple photographs appear only at the beginning (the invitation and the first page) and in the closing — keep it that way when adding photos.

To use the real church photo, replace the placeholder file (keeping its name), run `npm run images`, and update the `alt` text in the config.

`npm run images` never deletes files. If a replacement photo is narrower than the old one, delete the old variants it no longer lists in `images.generated.ts` (for example `restaurant-2000.*`), or they will still be copied into the build.

## Opening film

| File | Used for |
| --- | --- |
| `public/video/champagne-ribbon-opening.mp4` | The film played by the first tap (16:9, 1024×576, 5 s, ~1.4 MB) |
| `public/video/champagne-ribbon-opening-poster.webp` | Its first frame, shown until the film is ready |
| `public/video/champagne-ribbon-opening-end.webp` | Its last frame, used only if the film stops early |
| `public/video/envelope-*.webp` | The envelope's flap and the paper under it, cut from the last frame (~28 KB) |

The film is copied into the build as it is (no re-encoding). The original in `photos/` is not used by the site.

After the film, the envelope opens in 3D. Over the film's last frame lies the same flap, cut from that frame and seen through a CSS camera fitted to the film's perspective, so the switch cannot be seen. The flap turns on its hinge and the photograph slides out, rises and settles on the first page's photograph (`afterFilmTimeline` in `src/animations/invitation.ts`, the `.env-*` styles in `src/styles/invitation.css`). The flap textures, the last frame and the camera numbers come from `scripts/film-envelope.mjs`, run once on a PNG of the film's last frame at its own size.

To replace it, keep both file names and use a 16:9 H.264 MP4 whose first frame is still, with the bow intact. Save it with "fast start" so it can play while it downloads (`ffmpeg -i in.mp4 -c copy -movflags +faststart champagne-ribbon-opening.mp4`). Then regenerate the poster from its first frame (`ffmpeg -i champagne-ribbon-opening.mp4 -frames:v 1 -quality 84 champagne-ribbon-opening-poster.webp`). The colours of the table around the film are set in `src/styles/invitation.css` (`--table-top`, `--table-bottom` and `.inv-film::after`). They are sampled from this film's edges and must be re-sampled for a different one. A different film also needs the envelope redone: trace the envelope's corners, its flap and the ribbon near it on the new last frame (the outlines at the top of `scripts/film-envelope.mjs`), run `node scripts/film-envelope.mjs last-frame.png` (for example with `ffmpeg -sseof -0.1 -i champagne-ribbon-opening.mp4 -update 1 -frames:v 1 last-frame.png`), and copy the camera numbers it prints into the "envelope opens" section of `invitation.css`.

## Personal links for each guest

Add `?to=` to the link to greet guests by name above the invitation:

```
https://<user>.github.io/<repo>/?to=Maria%20%26%20Ion
```

The greeting then reads "Dear Maria & Ion, you have received a special invitation". (`%20` is a space and `%26` is `&`.)

## Deploying to GitHub Pages

1. Create a GitHub repository and push this project to the `main` branch.
2. In the repository: **Settings → Pages → Build and deployment → Source: GitHub Actions**.
3. Every push to `main` now builds and publishes the site (see [`.github/workflows/deploy.yml`](.github/workflows/deploy.yml)). The address appears in the workflow run and under Settings → Pages.

The site uses a relative base path, so it works at `https://<user>.github.io/<repo>/`, on a custom domain, or in any sub-folder. The workflow passes the final URL to the build so WhatsApp link previews show the photo.

> The page contains `noindex`, so search engines won't list it. Anyone with the link can still open it, and GitHub Pages sites from free accounts require a public repository.

## Project structure

```
photos/                     source photographs (processed by `npm run images`)
public/images/              optimised photos, paper texture
public/video/               the opening film, its first and last frames, the envelope's textures
scripts/optimize-images.mjs image pipeline (sharp)
scripts/film-envelope.mjs   the film's envelope in 3D: camera fit + textures (run once per film)
src/
  config/wedding.config.ts  ← every wedding detail
  animations/
    invitation.ts           opening choreography (GSAP): the envelope after the film, or fully drawn
    scrollAnimations.ts     scroll-linked motion vocabulary
  components/
    RibbonInvitation/       the opening: film (film.ts) + its envelope in 3D; card + SVG ribbon (fallback)
    OliveSprig/             SVG olive sprig (line drawing / filled)
    ScrollHint/             animated scroll indicator on the first page
    WaxSeal/                SVG wax seal with the couple's initials
    Countdown/              live countdown (first page only)
    LocationSection/        cinematic venue scene + Google Maps button
    SectionTransition/      intertitles between scenes
    ResponsiveImage/        AVIF/WebP <picture> with blur placeholder
  sections/                 Introduction, Story, Church, Reception, FinalMessage
  styles/                   design tokens (Tailwind v4 @theme), invitation CSS
```

## Design notes

- **Palette**, sampled from the photographs: ivory paper, champagne, the sand of the suit, antique gold for hairlines, champagne satin for the ribbon, and sage (the foliage) for the olive sprig and the wax seal.
- **Type**: Cormorant Garamond (light and italic) for display, and Jost in spaced capitals for details. Both are self-hosted and cover Romanian diacritics.
- **Motion**: transform and opacity only, tied to natural scrolling. There is no scroll hijacking, pinning or snapping. The opening can be skipped at any moment (tap, swipe, scroll, Esc or the Skip button). With *reduce motion* enabled, the film is not played or downloaded (its first frame is shown), the invitation simply crossfades to the page, and scroll effects are off.
- **Accessibility**: semantic sections and headings, real `<button>` and `<a>` elements, `<time>` and `<address>` markup, focus management after the opening, and AA-contrast text colours.

## Credits

The placeholder church photograph comes from Unsplash under the free [Unsplash License](https://unsplash.com/license):
church interior (`photo-1761393971608-4aff0c24bf54`). Replace it with the real church before sending.
