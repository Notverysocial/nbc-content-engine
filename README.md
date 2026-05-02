# NBC Content Engine

Internal Next.js app for depositing, tagging, and retrieving NBC media assets on the Railway content engine.

## Stack

- Next.js 16 (App Router)
- Tailwind CSS v4
- TypeScript
- Cookie-based password gate (no DB)
- Local JSON sidecar for asset metadata (`data/asset-metadata.json`)

## Tabs

- **Deposit** — drag-drop upload to Railway, with optional auto-tag from filename and similarity detection on upload.
- **Vault** — browse all clips, filter by character / location / camera / time-of-day / narrative role / episode, single or bulk tag, see usage counts and similar-clip groupings.
- **Composer** — assemble a sequence of clips and get a live diversity score with flags (repeated character, repeated location, repeated camera, overused). One-click swap to alternative angles from the same scene/beat. "Commit usage" bumps `usageCount` on every clip in the sequence.

## Metadata fields

Per asset (keyed by Railway URL): `character[]`, `location`, `action[]`, `mood[]`, `camera`, `timeOfDay`, `narrativeRole`, `episode`, `scene`, `beat`, `usageCount`, `similarTo[]`, `notes`.

Storage is a sidecar at `data/asset-metadata.json`. Local writes persist immediately. On Vercel, fs writes don't survive between requests — tag clips locally, commit the JSON, then redeploy. The file is included in the build via `outputFileTracingIncludes` so reads work in production.

## Local development

```bash
npm install
cp .env.example .env.local
npm run dev
```

Open http://localhost:3000 — default password is `nbc2026` (override via `APP_PASSWORD`).

## Environment variables

| Name | Default | Description |
| ---- | ------- | ----------- |
| `NEXT_PUBLIC_RAILWAY_URL` | `https://remotion-template-production-49f4.up.railway.app` | Railway content-engine base URL (no trailing slash). |
| `APP_PASSWORD` | `nbc2026` | Shared password for the gate. |

## Deploy

```bash
npx vercel --prod
```

Set `APP_PASSWORD` and (optionally) `NEXT_PUBLIC_RAILWAY_URL` as Vercel env vars before deploying.

## Captions (drawtext compose pipeline)

Bake "manga-mode" intertitles directly into a clip via ffmpeg `drawtext`. Lower-third
amber text on a 62%-opacity black plate, 0.4s fade in/out, multi-caption chaining.

### Files

- `assets/fonts/BarlowCondensed-Bold.ttf` — bundled caption font.
  Substitutes for `LiberationSansNarrow-Bold` (deprecated upstream and not on Google Fonts);
  Barlow Condensed Bold is the closest open-license narrow bold sans-serif on Google Fonts (OFL).
  Override with `CAPTION_FONT=/path/to/font.ttf` or the `fontPath` field in API requests.
- `lib/captions.ts` — `buildDrawtextFilter()` / `buildCaptionFilterChain()` produce
  the ffmpeg filter string from `{ text, startTime, endTime }` entries plus a `CaptionStyle`.
- `lib/compose-with-captions.ts` — `composeWithCaptions()` runs ffmpeg with the
  drawtext chain, supporting concat across multiple input clips.
- `scripts/test-caption.sh` — renders `THE HEIR WALKS ALONE` (t=1.0–4.0) onto an
  input clip (or a generated test pattern) and extracts a frame at t=2.0 for review.
- `app/api/compose-caption/route.ts` — POST endpoint that drives the same library.

### Filter spec (from R&D)

| Property | Value |
| -------- | ----- |
| Font | Barlow Condensed Bold (LiberationSansNarrow-Bold substitute) |
| Color | `#F5E6CC` @ 95% opacity |
| Border | 2px black outline + 2px y-shadow |
| Plate | `0x0A0A0A` @ 62%, `boxborderw=24` |
| Position | `y=h-h/6-text_h/2` (lower-third), x centered |
| Fade | 0.4s in / 0.4s out via `alpha` expression |
| Enable | `between(t, startTime, endTime)` per caption |

### ffmpeg requirement

`drawtext` requires `libfreetype`. Homebrew's default `ffmpeg` formula does **not**
include it — install `ffmpeg-full` for local dev:

```bash
brew install ffmpeg-full
export PATH="/opt/homebrew/opt/ffmpeg-full/bin:$PATH"
```

On Railway/Linux, the `ffmpeg` package usually has libfreetype enabled. On Vercel
serverless, ffmpeg is unavailable, so the API route is a local/Railway-side tool.

### CLI usage

```bash
# generated 5s test pattern
scripts/test-caption.sh

# your own clip
scripts/test-caption.sh path/to/clip.mp4

# outputs: test_caption.mp4 + test_caption_frame.png
```

### Library usage

```ts
import { composeWithCaptions } from "@/lib/compose-with-captions";

await composeWithCaptions({
  inputs: [{ path: "/abs/clip-a.mp4" }, { path: "/abs/clip-b.mp4" }],
  output: "/abs/out.mp4",
  captions: [
    { text: "THE HEIR WALKS ALONE", startTime: 1.0, endTime: 4.0 },
    { text: "HOUSE VALE FALLS",     startTime: 7.5, endTime: 10.5 },
  ],
});
```

### API usage

```bash
curl -X POST http://localhost:3000/api/compose-caption \
  -H "Cookie: nbc_auth=ok" \
  -H "Content-Type: application/json" \
  -d '{
    "inputs": ["/abs/path/clip.mp4"],
    "captions": [
      {"text": "THE HEIR WALKS ALONE", "startTime": 1.0, "endTime": 4.0}
    ]
  }'
```

Response: `{ ok, output, durationMs, captionCount, inputCount, ffmpegArgs }`.

## Notes

- Uploads go directly browser → Railway (base64 JSON), so they bypass Vercel's serverless body-size limit.
- Railway's upload endpoint enforces ~10 MB total per request — very large files may need pre-compression.
