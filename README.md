# Wedding Invitation

An interactive, cinematic digital wedding invitation: a static React site deployed to GitHub Pages.

Guests open a link (usually from WhatsApp) and find an ivory envelope tied with a champagne satin ribbon, lying on a cream table. The first tap plays a short film once: the bow comes undone, the ribbon slides away and the envelope opens. The couple's photograph is already inside: as the flap lifts, it uncovers the photograph through the envelope's V-shaped mouth, first in the flap's shade, then in the light. Once the envelope lies still, the photograph slides out over the opening onto the open flap. It then rises from the table and grows, keeping its proportions and framing, until it fills the screen, while the table gives way to the paper behind it. The photograph stays as the first page's background: its lower part gives way to the paper as the names, the date (the headline under the names) and a small live countdown appear over it, with a quiet scroll indicator. Until the guest first scrolls, that indicator is replaced by a fingertip's fine gold outline pressing and gliding up beside "Glisează în jos"; it then dissolves for good. From there the page scrolls as one continuous story: a short editorial page (words only, naming the parents and the godparents), the church, the reception, and a closing page with the couple's monogram seal.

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
| Parents and godparents (named before the church) | `family` |
| Calendar event: its name, when it ends | `calendar` |
| Background music (file, title, artist) | `music` |
| Visit statistics (your Google Sheet's address) | `analytics` |
| Photographs and their crop focus | `images`, `ceremony.image`, `reception.image` |
| All texts (intro, closing, interludes…) | `messages` |
| Interface labels (Days, Hours, Open invitation…) | `labels` |
| Language / date format | `locale` (e.g. `"ro-RO"`) |

Lines marked `TODO` are placeholders and must be replaced before the link is sent.

### Map buttons

Each venue gets a universal Google Maps link. It opens the Google Maps **app** on Android and iOS when installed, and the browser otherwise. For an exact pin, set `maps.coordinates` (in Google Maps, right-click the venue and click the coordinates to copy them). Alternatively, paste a shared link into `maps.url`, or add a `maps.placeId`.

### Add to calendar

The last button of the invitation puts the wedding into the guest's own calendar: start at the ceremony (`ceremony.time`), end at `calendar.endTime`, the church as the location, and both venues with their times, addresses and map links in the notes, plus the reply-by line and two reminders (the day before, two hours before). Everything comes from the config file; nothing needs editing by hand.

- **iPhone, iPad, Mac** — the build publishes the event as `nunta.ics` (made from the config by `vite.config.ts`), which Safari opens straight in Calendar ("Add to Calendar").
- **Samsung phones** (Chrome or Samsung Internet) — the button downloads the same `nunta.ics`, which opens in Samsung Calendar ("Open" on the download, then save); a line under the button says so. Unlike Google Maps, no calendar app takes over web links, and browsers don't let a page open the calendar's new-event screen directly, so the file is the one way into the phone's own calendar app. Chrome no longer names the phone model in its user agent, so the model ("SM-…") is asked for through User-Agent Client Hints.
- **Other Android phones and computers** — Google Calendar's new-event form opens already filled in (most of these phones use Google Calendar, which cannot open .ics files); once saved, it shows in the phone's calendar.
- **Apps' built-in browsers** (Messenger, Instagram, Facebook) can't reach the phone's calendar. There, the button copies the invitation link and asks the guest to open it in Safari or Chrome.

### Time zone

`utcOffset` is the offset at the wedding location **on the wedding day**. Romania is `+03:00` in summer and `+02:00` in winter. This keeps the countdown exact for guests abroad.

### Translating

Set `locale` to the language (dates are formatted automatically, e.g. `"ro-RO"` gives "sâmbătă, 12 iunie 2027") and translate `messages` and `labels`.

## Photographs

Source photos live in **`photos/<folder>/<name>.jpg`**. Run:

```bash
npm run images
```

This creates responsive AVIF and WebP versions in `public/images/`, a typed manifest with sizes and blur placeholders (`src/config/images.generated.ts`), and `public/og-image.jpg`, the preview picture shown when the link is shared (the ribbon-tied envelope, made from the opening film's poster, so the photographs stay a surprise). Reference a photo in the config as `"<folder>/<name>"`, e.g. `"church/church"`.

Photos are only resized and re-encoded. Colours and content are never altered. Use `position` (CSS `object-position`, e.g. `"50% 35%"`) to keep faces in frame when a photo is cropped.

| File | Used for |
| --- | --- |
| `photos/couple/hero.jpg` | Inside the ribbon-tied invitation + first page |
| `photos/couple/embrace.jpg` | Closing page |
| `photos/church/church.jpg` | Religious ceremony (**placeholder**) |
| `photos/restaurant/restaurant.jpg` | Reception |

Couple photographs appear only at the beginning (the invitation and the first page) and in the closing — keep it that way when adding photos.

To use the real church photo, replace the placeholder file (keeping its name), run `npm run images`, and update the `alt` text in the config.

`npm run images` never deletes files. If a replacement photo is narrower than the old one, delete the old variants it no longer lists in `images.generated.ts` (for example `restaurant-2000.*`), or they will still be copied into the build.

## Opening film

| File | Used for |
| --- | --- |
| `public/video/champagne-ribbon-opening.mp4` | The film played by the first tap (16:9, 1024×576, 10 s, ~2.8 MB) |
| `public/video/champagne-ribbon-opening-poster.webp` | Its first frame, shown until the film is ready; also the link preview (run `npm run images` after replacing it) |
| `public/video/champagne-ribbon-opening-end.webp` | Its last frame, used only if the film stops early |

The film is copied into the build as it is (no re-encoding).

The film unties the bow and opens the envelope by itself. The photograph lies in the envelope's plane, seen through a CSS camera fitted to the film's perspective, and only through the envelope's open mouth (the V between its side folds, `data-clip="mouth"`). It is there from ~5.6 s, the first frame in which the flap starts to lift off the mouth. While the film plays, `followEnvelope` (`src/components/RibbonInvitation/envelopeTrack.ts`) keeps it in the envelope frame by frame. It shows only the part of the mouth the rising flap has uncovered, follows the film's camera as it draws back slightly, and takes the light inside the envelope as the flap's shade leaves it. All three were measured on the film. The film's last ~2 seconds show the envelope lying open and still. At ~7.9 s (the `tail` passed to `playFilmOnce` in `RibbonInvitation.tsx`) the photograph slides out over the opening onto the open flap while the film plays on beneath, then rises and grows into the first page's full-screen photograph. That photograph sits in a frame with the print's exact proportions (`.intro-photo` in `src/styles/index.css`), so the print lands on it pixel for pixel (see `afterFilmTimeline` in `src/animations/invitation.ts`, and the "photograph comes out of the envelope" section of `src/styles/invitation.css`).

To replace the film:

1. Keep the three file names and use a 16:9 H.264 MP4 whose first frame is still, with the bow intact.
2. Save it with "fast start" so it can play while it downloads: `ffmpeg -i in.mp4 -c copy -movflags +faststart champagne-ribbon-opening.mp4`.
3. Regenerate the poster from its first frame: `ffmpeg -i champagne-ribbon-opening.mp4 -frames:v 1 -quality 84 champagne-ribbon-opening-poster.webp`.
4. Regenerate the end frame from its last frame: `ffmpeg -sseof -0.1 -i champagne-ribbon-opening.mp4 -update 1 -frames:v 1 -quality 84 champagne-ribbon-opening-end.webp`.
5. Re-sample the colours of the table around the film from the new film's edges. They are in `.inv-film::before` and `.inv-film::after` in `src/styles/invitation.css`, plus `TABLE_EDGE` in `invitation.ts` for the scrollbar gutter.
6. Re-measure the envelope (its corners, the camera, the mouth) and update the numbers documented at the top of that CSS section.
7. Re-measure, frame by frame, from the moment the flap starts to lift: the envelope's movement, the flap's edge over the mouth, and the light inside it (`envelopeTrack.ts`).
8. Update the moment the photograph slides out (`tail`).

## Background music

The music starts with the tap that opens the invitation (browsers allow sound only after a tap; if the guest opens it with a swipe, it starts with their next touch). It fades in, loops, pauses while the guest is in another app and resumes when they come back. The small round button in the top corner is always on screen: four fine bars sway while it plays, a crossed-out note shows it is off. A guest who turns it off keeps it off on later visits.

The song is **Alex Warren — "Ordinary"**, the couple's choice, taken from their own copy. It is a commercial recording, protected by copyright and not free to share: if this repository is public on GitHub, the file is public too, and the label can ask GitHub to take it down. Keep the repository private, or swap in a freely licensed piece.

`public/audio/alex-warren-ordinary.mp3` holds the sound only (no video): the silence at both ends trimmed, with short fades so the loop restarts softly, normalised to **−30 LUFS** — quiet, truly in the background. The level lives in the file because iPhones ignore the page's volume and play the file as it is; −30 is about 12 dB below a normal music level, so raise or lower that one number to taste. MP3 at ~110 kb/s (2.6 MB, streamed while it plays).

To use another song, put it in `public/audio/` and change `music` in the config (`src`, plus `title` and `artist` for the phone's media controls). Prepare it the same way with [ffmpeg](https://ffmpeg.org/) (a video file works too, only its sound is kept):

```sh
ffmpeg -i song.m4a -map 0:a -map_metadata -1 \
  -af "loudnorm=I=-30:TP=-1.5:LRA=11,aresample=44100" \
  -c:a libmp3lame -q:a 5 public/audio/song.mp3
```

For a classical or other very dynamic recording, add `acompressor=threshold=-30dB:ratio=1.8:attack=80:release=900:knee=6,` before `loudnorm` so its quiet passages still carry on a phone's speaker. Never leave the original (video) file in `public/`: everything there is published with the site.

Delete the `music` block for no music at all (the button disappears with it).

## Statistics

How many guests opened the link, opened the invitation, how far they read and which buttons they tapped, written to **your own Google Sheet**. No outside statistics service is involved, nothing is paid, and nobody else sees the data. Each event becomes a row in the sheet's **Vizite** tab, and a **Rezumat** tab adds them up by itself. The receiving script is [`stats/statistici.gs`](stats/statistici.gs). It lives in the repository only; it is not published with the site.

**Setup (once, about 5 minutes):**

1. Create a new Google Sheet ([sheets.new](https://sheets.new)) and name it, e.g. *Statistici nuntă*.
2. **Extensions → Apps Script.** Delete the sample code, paste the whole of `stats/statistici.gs`, and save (the disk icon).
3. In the toolbar, choose the function **`setup`** and click **Run**. Google asks for permission the first time: choose your account → *Advanced* → *Go to … (unsafe)* → *Allow*. The warning appears because the script is your own and unverified. It can touch only this spreadsheet. The **Rezumat** and **Vizite** tabs appear.
4. **Deploy → New deployment →** the gear icon → **Web app**. Set *Execute as*: **Me** and *Who has access*: **Anyone**. Do not choose *Anyone with a Google account*: guests would be sent to a Google sign-in page and never counted. Then click **Deploy** and copy the **Web app URL**, which ends in `/exec`. If you are signed in to several Google accounts, the URL may contain `/u/1/`. That part is ignored, but you can delete it. To check the URL the way a guest would see it, open it in a **private (incognito) window**: it should say "Statisticile invitației funcționează." A Google sign-in page means the access is wrong. A company or school Google account may not offer *Anyone* at all; in that case use a personal Gmail account.
5. Paste the URL into `analytics.endpoint` in the config, then commit and push.
6. On each of your own phones and computers, open the invitation once with `?fara-statistici` at the end of the link (e.g. `https://name.github.io/wedding/?fara-statistici`). That browser is left out of the statistics from then on; `?cu-statistici` counts it again. Statistics are also never collected on `localhost`, your home network or `npm run dev`.

If the times in the sheet are off by an hour or two, set *File → Settings → Time zone* to Bucharest. After editing the script, use *Deploy → Manage deployments → Edit (pencil) → Version: New version* so the URL stays the same. A new deployment would get a new URL.

**What you see in "Rezumat":**

- **Parcurs**: the path through the invitation, step by step. For each step, *Persoane* counts the phones or computers that reached it (a guest who opens the link twice is one person), *Vizite* counts how many times, and *%* is the share of everyone who opened the link.
- **Butoane**: the same counts for the Maps, calendar and music buttons.
- **Adaugă în calendar, de pe**: which way the calendar was opened (iPhone / Mac, Samsung, Google Calendar, an app's built-in browser).
- **Dispozitiv** (iPhone, Android, iPad, computer) and **Ziua** (links opened per day), to the right.

| Event | When |
| --- | --- |
| `Link deschis` | the page loaded (search-engine robots and link previews are not counted) |
| `Invitație deschisă` | the guest tapped the ribbon |
| `A ajuns la: părinți și nași` / `biserica` / `restaurantul` / `final` | that part of the invitation was well on screen |
| `A derulat până jos` | the very end (the calendar button) was in view |
| `Google Maps: biserica` / `Google Maps: restaurantul` | the venue's Maps button |
| `Adaugă în calendar` | the calendar button (the *Detalii* column says how it opened) |
| `Muzică oprită` / `Muzică pornită` | the music button |

Each event is counted at most once per visit. A **Vizite** row holds the time, a visitor code, a visit code, the event, a detail and the kind of device. The visitor code is random and kept only in the guest's browser. Nothing else is sent: never the name from a personal link (`?to=…`), no cookies, no IP address in the sheet. Event names live in `src/lib/analytics.ts`. If you rename one, rename it in the script too and run `setup` again: that redraws *Rezumat* and keeps the rows.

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

The site uses a relative base path, so it works at `https://<user>.github.io/<repo>/`, on a custom domain, or in any sub-folder. The workflow passes the final URL to the build so link previews (WhatsApp, Messenger, Facebook) show the envelope picture.

Messenger and Facebook remember a link's preview for weeks, including a link that showed no picture the first time it was shared. To refresh it, open the [Sharing Debugger](https://developers.facebook.com/tools/debug/), paste the site's address and press **Scrape Again**. WhatsApp refreshes on its own after a while; a link with a new `?to=` is always read fresh.

> The page contains `noindex`, so search engines won't list it. Anyone with the link can still open it, and GitHub Pages sites from free accounts require a public repository.

## Project structure

```
photos/                     source photographs (processed by `npm run images`)
public/images/              optimised photos, paper texture
public/video/               the opening film, its first and last frames
public/audio/               the background music (see Background music)
scripts/optimize-images.mjs image pipeline (sharp)
stats/statistici.gs         the statistics sheet's script (pasted into Google Apps Script, not published)
src/
  config/wedding.config.ts  ← every wedding detail
  animations/
    invitation.ts           opening choreography (GSAP): the photograph out of the filmed envelope, or fully drawn
    scrollAnimations.ts     scroll-linked motion vocabulary
  components/
    RibbonInvitation/       the opening: film (film.ts) + the photograph coming out of it; card + SVG ribbon (fallback)
    OliveSprig/             SVG olive sprig (line drawing / filled)
    ScrollHint/             animated scroll indicator on the first page (and the one-time swipe gesture)
    WaxSeal/                SVG wax seal with the couple's initials
    Countdown/              live countdown (first page only)
    LocationSection/        cinematic venue scene + Google Maps button
    CalendarButton/         "add to calendar" at the end (event built in lib/calendar.ts)
    MusicToggle/            the music button in the top corner (playback in lib/music.ts)
    SectionTransition/      intertitles between scenes
    ResponsiveImage/        AVIF/WebP <picture> with blur placeholder
  sections/                 Introduction, Story, Church, Reception, FinalMessage
  styles/                   design tokens (Tailwind v4 @theme), invitation CSS
```

## Design notes

- **Palette**, sampled from the photographs: ivory paper, champagne, the sand of the suit, antique gold for hairlines, champagne satin for the ribbon, and sage (the foliage) for the olive sprig and the wax seal.
- **Type**: Cormorant Garamond (light and italic) for display, and Jost in spaced capitals for details. Both are self-hosted and cover Romanian diacritics.
- **Motion**: transform and opacity only, tied to natural scrolling. There is no scroll hijacking, pinning or snapping. Once started, the opening always plays to the end: taps, swipes, scrolling and keys are ignored until the first page appears. With *reduce motion* enabled, the film is not played or downloaded (its first frame is shown), the invitation simply crossfades to the page, and scroll effects are off.
- **Accessibility**: semantic sections and headings, real `<button>` and `<a>` elements, `<time>` and `<address>` markup, focus management after the opening, and AA-contrast text colours. The phone's text-size setting is followed up to 1.2× (`<meta name="text-scale">` in `index.html`, the cap on `html` in `src/styles/index.css`), so a very large setting cannot break the layout.

## Credits

The placeholder church photograph comes from Unsplash under the free [Unsplash License](https://unsplash.com/license):
church interior (`photo-1761393971608-4aff0c24bf54`). Replace it with the real church before sending.

Background music: Alex Warren — "Ordinary" (commercial recording, the couple's own copy; see Background music).
