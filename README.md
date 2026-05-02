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

## Notes

- Uploads go directly browser → Railway (base64 JSON), so they bypass Vercel's serverless body-size limit.
- Railway's upload endpoint enforces ~10 MB total per request — very large files may need pre-compression.
