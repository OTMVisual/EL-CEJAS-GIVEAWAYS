# El Cejas Giveaways

An Instagram giveaway picker for **El Cejas Meat Market**. Load every comment from a post, filter entries, draw winners live, share them as a 9:16 Instagram Story, and get a results certificate with a fairness proof.

It's one static web page: no server, no build step, no dependencies. Host it free on GitHub Pages.

## Features

| | |
|---|---|
| **Instagram API** | Paste your access token, pick the post from a grid or paste its link, and every comment is loaded (replies optional). Works with both *Instagram Login* tokens (`IGAA…`) and *Facebook Login* tokens (`EAA…`), detected automatically. |
| **Instagram Story image** | A 1080×1920 (9:16) winners image with your logo, giveaway name, prize and winners. Three styles (Red, Black, Light), optional alternates. On a phone, **Share to Instagram** opens Instagram directly; on a computer, **Download image**. |
| **Name your giveaway** | Set the giveaway name and prize before the draw, and edit them on the Results page any time. The certificate and Story update instantly. |
| **Rules** | Minimum tagged friends, "each friend counts once", required words or hashtags, deadline, replies on/off, excluded accounts, host auto-excluded. |
| **Entries** | 1 per person, 1 per comment, or 1 per group of tags, with a per-person cap. |
| **Live draw** | Full-screen stage with your logo, countdown, spinning names, winner ticket, confetti and sound. Built for going live or screen-recording. |
| **Winners & alternates** | Verify or disqualify each winner. A disqualified winner is automatically replaced by the next alternate. |
| **Certificate** | Printable or PDF results page, Copy as text, CSV of winners and of all participants. |
| **Fairness proof** | Winners come from `crypto.getRandomValues` and a SHA-256 seeded generator. Every draw shows its seed and a fingerprint of the entry list, so anyone can re-check it. |
| **Bilingual** | English and Spanish, with one-tap switching. |
| **AppSorteos API** | Paste your AppSorteos API key (AppSorteos → API Keys, starts with `pk_`) to list your AppSorteos giveaways, raffles and promotions and load their entries. Uses `https://app-sorteos.com/api/v2` with the `X-API-KEY` header. |
| **Also works without the API** | Paste comments or upload a CSV, or try the demo. |
| **History** | Past draws are saved in your browser. |

## Put it on GitHub (5 minutes)

1. Create a new repository on GitHub, for example `elcejas-giveaways`.
2. Upload every file in this folder, keeping the folder structure (`index.html`, `css/`, `js/`, `assets/`, `.github/`).
   With git:
   ```bash
   git init
   git add .
   git commit -m "El Cejas Giveaways"
   git branch -M main
   git remote add origin https://github.com/YOUR-USER/elcejas-giveaways.git
   git push -u origin main
   ```
3. On GitHub, open **Settings → Pages** and under **Source** choose **GitHub Actions**. The included workflow publishes the site on every push.
4. Your tool goes live at `https://YOUR-USER.github.io/elcejas-giveaways/`.

You can also just double-click `index.html` to run it on your own computer.

> **Never commit your access token.** The token is typed into the page at run time and stays in your browser. `.gitignore` also blocks common token and export file names.

## Getting an Instagram access token

The Instagram API only works for **Business** or **Creator** accounts, and only for **your own** posts.

**Option A: Instagram Login (simplest)**
1. Go to [developers.facebook.com](https://developers.facebook.com/), click **My Apps → Create App**, and choose the *Business* type.
2. Add the **Instagram** product and open **API setup with Instagram login**.
3. Add your Instagram account and click **Generate token**. Make sure `instagram_business_basic` and `instagram_business_manage_comments` are on.
4. Copy the token (starts with `IGAA`) and paste it into the tool.

**Option B: Facebook Login (Graph API Explorer)**
1. Your Instagram account must be linked to a Facebook Page.
2. Open the [Graph API Explorer](https://developers.facebook.com/tools/explorer/), pick your app, and add the permissions `instagram_basic`, `instagram_manage_comments`, `pages_show_list` and `pages_read_engagement`.
3. Click **Generate Access Token**, approve, and paste the token (starts with `EAA`) into the tool.

Tokens from the Explorer expire in about an hour. For a long-lived token (60 days), use Meta's [access token debugger](https://developers.facebook.com/tools/debug/accesstoken/) → *Extend access token*.

## Using your AppSorteos API key

1. In AppSorteos, open **API Keys** and copy the key (starts with `pk_`).
2. In the tool, choose **AppSorteos**, paste the key and click **Load my giveaways**.
3. Tap a giveaway, raffle or promotion to load its entries, then continue to Rules and Draw as normal.

Notes:
- AppSorteos's public API documentation only lists the endpoints (`/giveaways`, `/raffles`, `/raffles/{id}`, `/promotions`, `/promotions/{id}/leads`), not every data field. The tool detects participant lists automatically. If it can't find them, open **Show what AppSorteos sent** and share that text (your key is never included).
- If AppSorteos doesn't allow other websites to read its API from the browser, the tool says so. In that case, export the participants from AppSorteos and upload the file under **Paste / CSV**.
- Never commit your key to the repository. It's typed into the page and stays in your browser.

## How a draw is checked

1. The entry list (each username and their number of entries, sorted) is hashed with SHA-256. That's the **fingerprint**.
2. A 128-bit random **seed** is generated with `crypto.getRandomValues`.
3. Winners are picked with SHA-256(`seed:fingerprint:counter`) as the random source, using rejection sampling so there's no bias.
4. Seed + fingerprint are printed on the certificate. Re-running with the same participants CSV and seed gives the same winners.

## Customize

Edit `js/config.js` to change the business name, logo, default Instagram username, language and API version. Replace `assets/logo.jpg` with your own square logo, then regenerate `js/logo-data.js` (used to draw the Story image) with:

```bash
python3 -c "import base64;d=base64.b64encode(open('assets/logo.jpg','rb').read()).decode();open('js/logo-data.js','w').write('window.LOGO_DATA = \"data:image/jpeg;base64,'+d+'\";\n')"
```

 Colors live at the top of `css/styles.css`, and all text is in `js/i18n.js` (English + Spanish).

## Files

```
index.html               page + custom SVG icon set
css/styles.css           styles (brand colors at the top)
js/config.js             brand & settings
js/i18n.js               English / Spanish text
js/app.js                app logic
js/logo-data.js          logo embedded for the Story image
assets/logo.jpg          El Cejas logo
assets/favicon.svg       browser tab icon
.github/workflows/       GitHub Pages deploy
```

## Privacy

Everything runs in your browser. Comments and results are never uploaded anywhere. The access token is only sent to Instagram's own API (`graph.instagram.com` / `graph.facebook.com`), and is saved on the device only if you turn on **Remember on this device**.

## License

Code: MIT. The El Cejas name and logo belong to El Cejas Meat Market.
