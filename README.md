# Wedding Invitation

An interactive, cinematic digital wedding invitation: a static React site deployed to GitHub Pages.

Guests open a link (usually from WhatsApp) and find a sealed ivory envelope. Tapping the wax seal cracks it, the flap turns open, the invitation card rises out, and its photograph grows into the full introduction. From there the page scrolls as one continuous story: names, date and countdown, the church, the reception, and a closing page sealed with the couple's monogram.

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
| `photos/couple/hero.jpg` | Invitation card + introduction + link preview |
| `photos/couple/together.jpg` | Arched photo beside the date |
| `photos/couple/bride.jpg`, `groom.jpg` | "Two hearts, one story" portraits (optional) |
| `photos/couple/embrace.jpg` | Closing page |
| `photos/church/church.jpg` | Religious ceremony (**placeholder**) |
| `photos/restaurant/restaurant.jpg` | Reception |

To use the real church photo, replace the placeholder file (keeping its name), run `npm run images`, and update the `alt` text in the config.

`npm run images` never deletes files. If a replacement photo is narrower than the old one, delete the old variants it no longer lists in `images.generated.ts` (for example `restaurant-2000.*`), or they will still be copied into the build.

## Personal links for each guest

Add `?to=` to the link to greet guests by name on the envelope:

```
https://<user>.github.io/<repo>/?to=Maria%20%26%20Ion
```

The envelope then reads "Dear Maria & Ion, you have received a special invitation". (`%20` is a space and `%26` is `&`.)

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
scripts/optimize-images.mjs image pipeline (sharp)
src/
  config/wedding.config.ts  ← every wedding detail
  animations/
    envelope.ts             envelope choreography (GSAP timelines)
    scrollAnimations.ts     scroll-linked motion vocabulary
  components/
    Envelope/               the 3D envelope scene
    WaxSeal/                SVG wax seal with the couple's initials
    Countdown/              live countdown
    LocationSection/        cinematic venue scene + Google Maps button
    SectionTransition/      intertitles between scenes
    ResponsiveImage/        AVIF/WebP <picture> with blur placeholder
  sections/                 Introduction, WeddingDate, Church, Reception, FinalMessage
  styles/                   design tokens (Tailwind v4 @theme), envelope CSS
```

## Design notes

- **Palette**, sampled from the photographs: ivory paper, champagne, the sand of the suit, antique gold for hairlines, and sage (the ribbons and foliage) for the wax seal and envelope liner.
- **Type**: Cormorant Garamond (light and italic) for display, and Jost in spaced capitals for details. Both are self-hosted and cover Romanian diacritics.
- **Motion**: transform and opacity only, tied to natural scrolling. There is no scroll hijacking, pinning or snapping. The envelope can be skipped at any moment (tap, swipe, scroll, Esc or the Skip button). With *reduce motion* enabled, the envelope simply crossfades and scroll effects are off.
- **Accessibility**: semantic sections and headings, real `<button>` and `<a>` elements, `<time>` and `<address>` markup, focus management after the envelope, and AA-contrast text colours.

## Credits

The placeholder church photograph comes from Unsplash under the free [Unsplash License](https://unsplash.com/license):
church interior (`photo-1761393971608-4aff0c24bf54`). Replace it with the real church before sending.
