# NBC Content Engine

Internal Next.js app for depositing and retrieving NBC media assets on the Railway content engine.

## Stack

- Next.js 16 (App Router)
- Tailwind CSS v4
- TypeScript
- Cookie-based password gate (no DB)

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
