# TFRRS Stats Tool

Search XC and track athletes and teams, compare fastest lineup averages, and dig into race results.
Live at **https://tfrrs.anton-michna.com** and linked from [anton-michna.com](https://anton-michna.com).

## Layout

| Folder | What | Hosted on |
|---|---|---|
| `frontend/` | React + Vite + Tailwind app | Cloudflare Pages (`tfrrs.anton-michna.com`) |
| `api/` | NestJS API + TFRRS scraper (PostgreSQL via TypeORM) | Render (Docker, see `render.yaml`) with a Neon database |
| `.github/workflows/nightly-scrape.yml` | Calls `POST /api/nightlyScrape` every night | GitHub Actions |

## Local development

```bash
cd api && npm install && npm run start:dev        # http://localhost:8080/api
cd frontend && npm install && VITE_API_URL=http://localhost:8080 npm run dev
```

The API needs `DATABASE_URL` in `api/.env`. `FRONTEND_URL` is a comma-separated list of origins allowed by CORS (defaults to `http://localhost:5173`).

## Deployment

- **Frontend (Cloudflare Pages):** root directory `frontend`, build command `npm run build`, output directory `dist`, env var `VITE_API_URL` = the Render API URL. `frontend/public/_redirects` sends every route to `index.html` so links to athlete pages work on a fresh load.
- **API (Render):** see [RENDER_DEPLOYMENT.md](RENDER_DEPLOYMENT.md).
- **Nightly scrape:** repo secrets `API_URL` and `CRON_SECRET` (same value as the Render service's `CRON_SECRET`).
