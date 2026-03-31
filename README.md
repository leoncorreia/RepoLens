# RepoLens

RepoLens is a **Next.js 16 (App Router)** app that presents a GitHub portfolio project in a recruiter-friendly layout and exposes a **grounded AI chat** powered by **KIMI (Moonshot)** and **HydraDB** retrieval over ingested repository text.

The default catalog includes one project:

- [`leoncorreia/Analytics-Projects`](https://github.com/leoncorreia/Analytics-Projects)

There is **no user login**, **no GitHub OAuth**, and **no secrets in client code**. Repository fetching, ingestion, HydraDB calls, and LLM calls run **server-side** only.

## Features

- Landing page (`/`) with a polished project card
- Project page (`/projects/analytics-projects`) with curated metadata and an AI panel
- Server-side ingestion pipeline: GitHub → normalize → chunk → label → HydraDB
- Chat API: HydraDB `full_recall` → grounded prompt → KIMI streaming (NDJSON) → source labels

## How to run locally

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment**

   Create a `.env.local` file at the repo root and fill in:

   - `GMI_API_KEY` (or `KIMI_API_KEY` / `MOONSHOT_API_KEY`) from [Moonshot / KIMI](https://platform.moonshot.ai)
   - `HYDRADB_API_KEY` and `HYDRADB_TENANT_ID` from [HydraDB](https://hydradb.com)

3. **Ingest the repository into HydraDB** (required before chat retrieval works)

   ```bash
   npm run ingest analytics-projects
   ```

   Or call the HTTP endpoint (set `INGEST_SECRET` and send `Authorization: Bearer …`):

   ```bash
   curl -X POST http://localhost:3000/api/ingest \
     -H "Content-Type: application/json" \
     -H "Authorization: Bearer YOUR_INGEST_SECRET" \
     -d "{\"projectSlug\":\"analytics-projects\"}"
   ```

4. **Start the dev server**

   ```bash
   npm run dev
   ```

   Open [http://localhost:3000](http://localhost:3000).

## Deploy to Vercel

1. Push this repository to GitHub and import the project in [Vercel](https://vercel.com).
2. Add environment variables in the Vercel project settings (same names as your `.env.local`).
3. After deploy, run ingestion once from a trusted environment:
   - Option A (recommended): run `npm run ingest analytics-projects` with production env vars so chunks are written into the production Hydra tenant.
   - Option B: call `POST /api/ingest` on the deployed URL with `Authorization: Bearer <INGEST_SECRET>`.
4. Redeploy when env vars change.

**Note:** Ingestion is not run automatically on deploy; you run it when the upstream repo changes or when you first configure HydraDB.

## Architecture decisions

| Area | Choice | Why |
|------|--------|-----|
| Retrieval | HydraDB `full_recall` on knowledge uploaded via `ingestion/upload_knowledge` (`app_knowledge`) | Managed hybrid retrieval with tenant + sub-tenant isolation per project slug |
| LLM | Moonshot OpenAI-compatible API (`/v1/chat/completions`) with streaming | KIMI requirement + simple SSE parsing |
| Transport | NDJSON stream from `/api/chat` | Easy to parse in the browser without extra client SDKs |
| GitHub | Public REST API (optional `GITHUB_TOKEN` for rate limits) | Matches “public repo only, no OAuth” |
| Grounding | Curated `src/data/projects.ts` + retrieved chunks in the user message | Keeps recruiter copy consistent while answers cite repo text |

## Tradeoffs

- **Ingestion is manual/on-demand** so deploys stay predictable and you avoid surprise API usage on every build.
- **Chunking is heuristic** (paragraph-aware + sliding windows)—good for prose and scripts; very large generated files are skipped by size and extension filters.
- **HydraDB latency and indexing** depend on their platform; chat handles empty retrieval by instructing the model to rely on curated metadata only.

## Assumptions

- The public source repo remains accessible at [`leoncorreia/Analytics-Projects`](https://github.com/leoncorreia/Analytics-Projects).
- KIMI uses Moonshot's OpenAI-compatible endpoint (`/v1/chat/completions`) with SSE streaming.
- In your environment, the credential can be provided as `GMI_API_KEY` (the app will also accept `KIMI_API_KEY` / `MOONSHOT_API_KEY`).
- HydraDB supports `tenants/create`, `ingestion/upload_knowledge` with `app_knowledge`, and `recall/full_recall`.
- Ingestion is triggered manually (CLI or protected API), not automatically at build-time.
- Only one seeded project slug exists in this MVP: `analytics-projects`.

## Future improvements

- Per-project ingest webhooks when the GitHub repo changes (still without OAuth, e.g. scheduled re-ingest).
- Stronger evaluation harness for chunk quality and retrieval hit rate.
- Optional export of “conversation + sources” as a PDF for recruiters.

## Project structure

- `src/app` — App Router pages and API routes (`/api/chat`, `/api/ingest`)
- `src/components` — UI (Shell, project page sections, chat panel)
- `src/data` — Typed curated metadata for portfolio projects
- `src/lib` — GitHub fetch, chunking, HydraDB client, retrieval, KIMI streaming, prompts, ingestion
- `scripts/ingest.ts` — CLI ingestion entry point

## License

Private / portfolio use unless you add a license file.
