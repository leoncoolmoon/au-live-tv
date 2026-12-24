# AU Live TV

A single-page player for Australian free-to-air TV and radio, built for phones.
No build step, no framework, no server. Scan a QR code, the page opens, one tap
and the channel is playing.

## What is in this folder

| File | Purpose |
|---|---|
| `index.html` | The whole app — player, channel list, ads, deep links |
| `channels.json` | Pinned channels, loaded first (fast path on a cold scan) |
| `radio.json` | Radio stations |
| `ads.json` | Ad cards. **This is the only file you edit to change an ad** |
| `ads.txt` | Authorised sellers. Empty until an ad network approves the site |
| `qr.html` | Generates printable QR codes for each channel |
| `privacy.html` | Privacy policy — required by ad networks |
| `sw.js` | Service worker: caches the shell, never caches video |
| `_headers`, `_redirects` | Cloudflare Pages only; GitHub Pages ignores them |
| `.nojekyll` | Tells GitHub Pages not to run Jekyll |

## Deploy to GitHub Pages

1. Create a **public** repository on GitHub, e.g. `au-live-tv`. Do not add a README.
2. From this folder:

```bash
git init -b main
git add .
git commit -m "AU Live TV player"
git remote add origin https://github.com/USERNAME/au-live-tv.git
git push -u origin main
```

3. Repository → **Settings → Pages** → Source: *Deploy from a branch* →
   Branch: `main`, folder: `/ (root)` → Save.
4. Wait about a minute. The site appears at
   `https://USERNAME.github.io/au-live-tv/`

Test a deep link: `https://USERNAME.github.io/au-live-tv/?c=ABCNews.au`

## Deploy to Cloudflare Pages (recommended once there is a real domain)

1. Cloudflare dashboard → **Workers & Pages → Create → Pages → Connect to Git**
2. Pick the same repository.
3. Build command: leave **empty**. Build output directory: `/`
4. Add a custom domain, e.g. `tv.example.com`, and create the CNAME at your DNS provider.

Every `git push` redeploys in about 30 seconds.

## Advertising

Live ads come from **Adsterra**, configured in `adsterra-config.js → ADSTERRA.banners`.
Each entry needs the `key` and the exact script `src` taken from that unit's
**Get code** popup (not the numeric Ad Unit ID).

| Unit | Where it appears |
|---|---|
| 320x50 | under the video on phones (≤800 px) |
| 728x90 | under the video on wider screens |
| 300x250 | bottom of the channel sidebar (desktop only) |
| 160x600 | right rail, only when the window is ≥1380 px |

Adsterra's banner tag reads a global `atOptions`, so the slots are written
inline, in document order, while the page is parsing (see `adsterraInline` in
`adsterra-config.js`). Do not put these tags in a custom iframe: Adsterra's
terms do not allow that without their prior written consent. Leave a `key`
empty to disable that unit. The Native Banner was removed.

The optional in-house card slots (`campaigns`) are currently empty. One card
looks like this:

```json
{
  "id": "example",
  "slot": ["stall", "bottom"],
  "title": "Title",
  "text": "One line",
  "url": "https://…",
  "terms": "Ad · affiliate link"
}
```

- `slot`: `stall` = card shown after 6 seconds of not playing, `bottom` =
  card under the player, `overlay` = the buffering overlay, `pause` = the card
  shown when the viewer pauses.

### Adding display ads later

When AdSense approves the site, put your IDs in `ads.json`:

```json
"adsense": { "client": "ca-pub-XXXXXXXXXXXXXXXX", "slot": "1234567890" }
```

and remove `"bottom"` from the card's `slot` array so the two do not compete.
Then paste the line AdSense gives you into `ads.txt`.

## Making poster codes

Open `/qr.html` on the deployed site, choose a channel group, press **Print**.
Print at 100% scale — shrinking the page makes the codes harder to scan from
a distance. Always test one printed code with a phone before a print run.

For shorter, denser codes use `_redirects` (Cloudflare Pages only):

```
/abc    /?c=ABCNews.au   302
```

then point the QR at `https://tv.example.com/abc`.

## How the channel list loads

`channels.json` is a **curated snapshot**: every entry was tested for a working
manifest → variant → segment chain with cross-origin headers. On the day it was
built, 44 of the 79 entries in iptv-org's Australian list passed; the other 35
(dead, geo-blocked at the manifest, DRM, http-only) were left out. The live list
is no longer merged at runtime — doing so just added dozens of channels that
cannot play.

To rebuild the snapshot after streams change, run the curation script in the
parent folder of this repo (`node curate.mjs`). It rewrites `channels.json`.

A channel is matched by `key` (the original `tvg-id`), then by name, so `?c=`
keeps working. Only `https://` streams are accepted. Video is never proxied
through this site — the browser connects straight to the broadcaster.

## Known limits

- Most Australian broadcasters geo-block to Australian IPs.
- Hospital and public Wi-Fi commonly throttles or blocks video. The player starts
  at the lowest bitrate on purpose so it starts at all; if it stalls, mobile data
  is the answer.
- Channels with DRM or a login wall cannot play here.
