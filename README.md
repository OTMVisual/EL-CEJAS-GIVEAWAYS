# El Cejas Giveaways

An Instagram giveaway picker for **El Cejas Meat Market**. Collect the comments from a post as a CSV, filter the entries, draw winners live, and share the result as an Instagram Story image or video.

It's a static website: no server, no build step, no accounts, no API keys. Host it free on GitHub Pages.

## How it works

1. **Get the comments.** Open the **CSV export** page and use the **Auto-collector** on your Instagram post. It presses "load more comments" for you until every comment is showing, then downloads a CSV.
2. **Drop the CSV** into the giveaway tool.
3. **Set the rules**: tagged friends, required words, deadline, excluded accounts, entries per person.
4. **Draw** live with a countdown (up to 60 seconds), spinning names and confetti.
5. **Share** the certificate, a 9:16 Story image, or a **Story video** of the whole draw.

## Features

| | |
|---|---|
| **CSV in** | Drop or paste a CSV from the exporter, AppSorteos, Instaloader or any spreadsheet. Comma, semicolon and tab files are detected automatically. |
| **Rules** | Minimum tagged friends, "each friend counts once", required words or hashtags, deadline, replies on/off, excluded accounts, your own account left out. |
| **Entries** | 1 per person, 1 per comment, or 1 per group of tags, with a per-person cap. |
| **Live draw** | Full-screen stage with your logo, countdown up to 60 s, spinning names, winner ticket, confetti and sound. |
| **Winners & alternates** | Verify or disqualify each winner; the next alternate takes their place automatically. |
| **Name your giveaway** | Set the name and prize before the draw and edit them any time on the Results page. |
| **Story image** | 1080×1920 PNG of the winners in Red, Black or Light style. |
| **Story video** | The countdown, spin and reveal as a vertical MP4 with sound, made in your browser. |
| **Certificate** | Printable / PDF results page, copy as text, CSV of winners and participants. |
| **Fairness proof** | Winners come from `crypto.getRandomValues` and a SHA-256 seeded generator. Each draw shows its seed and a fingerprint of the entry list, so anyone can re-check it. |
| **Bilingual** | English and Spanish. |

## Story video settings

The video is encoded frame by frame in the browser (WebCodecs + the open-source [mp4-muxer](https://github.com/Vanilagy/mp4-muxer), MIT, included in `js/vendor/`) using Instagram's recommended Story format:

| Setting | Value |
|---|---|
| Size | 1080 × 1920 (9:16) |
| Frame rate | 30 fps, constant |
| Video | H.264 High profile, ~8 Mbps, keyframe every 15 frames (half the frame rate) |
| Audio | AAC-LC, 128 kbps, 48 kHz stereo |
| Container | MP4 with the index at the start ("fast start") |
| Length | Always under 60 seconds (one Story card); long countdowns are shortened in the video |

Text stays inside Instagram's safe zones so the profile bar and reply box don't cover it. Rendering takes a few seconds in Chrome, Edge or Safari 16.4+. On a phone, **Share to Instagram** opens the share sheet; on a computer, **Download video** and send it to your phone. Browsers without WebCodecs (older Firefox) record in real time instead and may save WebM; use Chrome or Safari for MP4.

## Comment exporter (CSV)

Open **export.html** (or **CSV export** in the giveaway header).

| Tab | What it does |
|---|---|
| **Auto-collector** | Collects every comment and reply from any Instagram post you can see, in your own logged-in browser. It keeps pressing ⊕ (load more comments) and "View replies" until everything is showing, then downloads a CSV. |
| **Convert a file** | Turns files from other tools into clean CSVs: Instaloader's `*_comments.json`, most JSON exports, and CSV. You can also paste. |

**Downloads:** Comments CSV (user, comment, tags, likes, reply flag, date, links), Unique users CSV (one row per person with comment and tag counts), Giveaway CSV (`username,comment,date`) and JSON. Pick `;` as the separator for Excel in Spanish. **Run a giveaway with these comments** sends everything straight to the giveaway tool.

### Auto-collector: Chrome / Edge extension (recommended)

1. Download `assets/elcejas-collector-extension.zip` (button on the export page) and unzip it.
2. Open `chrome://extensions` (Edge: `edge://extensions`), turn on **Developer mode**, click **Load unpacked** and pick the `elcejas-collector-extension` folder.
3. Open the post on instagram.com. Click the red **Collect comments** button (bottom left), or the extension's toolbar icon.
4. When the panel says **Done**, press **Download CSV**.

The extension asks for no permissions; it only runs on instagram.com pages. Instagram's page security doesn't block it the way it can block bookmarks.

**Other options:** a bookmark (drag *El Cejas Collector* to the bookmarks bar; some browsers block bookmark scripts on Instagram) or **Copy script** and paste it into the browser console (works in Safari and Firefox too). Use a computer: on phones Instagram's website hides most comments behind the app.

It pauses randomly between clicks, but it's still automated clicking on Instagram, so use it on your own giveaway posts and not nonstop. If Instagram redesigns its page, the collector may need an update. After editing `js/collector.js`, run `npm i terser && node tools/build.js` and re-zip `extension/`.

## Put it on GitHub

1. Create a repository (for example `EL-CEJAS-GIVEAWAYS`) and upload everything in this folder, keeping the folders (`index.html`, `export.html`, `css/`, `js/`, `assets/`, `.nojekyll`).
2. **Settings → Pages → Source: Deploy from a branch → main → / (root) → Save.**
3. After a minute it's live at `https://YOUR-USER.github.io/REPO-NAME/`.

You can also double-click `index.html` to run it on your own computer.

## How a draw is checked

1. The entry list (each username and their number of entries, sorted) is hashed with SHA-256. That's the **fingerprint**.
2. A 128-bit random **seed** comes from `crypto.getRandomValues`.
3. Winners are picked with SHA-256(`seed:fingerprint:counter`) as the random source, with rejection sampling so there's no bias.
4. Seed and fingerprint are printed on the certificate. Re-running with the same participants CSV and seed gives the same winners.

## Customize

Edit `js/config.js` for the business name, logo and Instagram username. Replace `assets/logo.jpg` with your own square logo, then regenerate `js/logo-data.js` (used for the Story image and video):

```bash
python3 -c "import base64;d=base64.b64encode(open('assets/logo.jpg','rb').read()).decode();open('js/logo-data.js','w').write('window.LOGO_DATA = \"data:image/jpeg;base64,'+d+'\";\n')"
```

Colors are at the top of `css/styles.css`; all text is in `js/i18n.js` (English + Spanish).

## Files

```
index.html               giveaway tool + custom SVG icon set
export.html              comment exporter (Auto-collector, file converter)
css/styles.css           styles (brand colors at the top)
js/config.js             brand settings
js/i18n.js               English / Spanish text
js/app.js                giveaway logic, Story image
js/video.js              Story video renderer
js/export.js             exporter logic
js/collector.js          Auto-collector (source)
js/bookmarklet.js        minified bookmark + console script (generated)
extension/               Chrome / Edge extension (also zipped in assets/)
tools/build.js           rebuilds the bookmark and extension copy
js/logo-data.js          logo embedded for image/video export
js/vendor/mp4-muxer.js   MP4 muxer (MIT, by Vanilagy)
assets/                  logo and favicon
```

## Privacy

Everything runs in your browser. Comments, results and videos are never uploaded anywhere.

## License

Code: MIT. `js/vendor/mp4-muxer.js` is MIT (see `js/vendor/mp4-muxer.LICENSE`). The El Cejas name and logo belong to El Cejas Meat Market.
