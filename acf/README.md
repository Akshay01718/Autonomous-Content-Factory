# Autonomous Content Factory

A production-ready full-stack multi-agent AI application that turns any source document into a complete marketing campaign kit — blog post, social media thread, and email teaser — using a three-agent pipeline built on the Anthropic Claude API.

---

## Architecture

```
┌─────────────────────────────────────────────────────┐
│                 Frontend (React + Vite)              │
│                   Deployed on Vercel                 │
└──────────────────────────┬──────────────────────────┘
                           │ SSE stream + REST
┌──────────────────────────▼──────────────────────────┐
│              Backend (Python + FastAPI)              │
│               Deployed on Railway/Render             │
│                                                     │
│  POST /api/pipeline/run   →  SSE stream             │
│  POST /api/pipeline/regen →  JSON                   │
│  GET  /health                                       │
└──────────────────────────┬──────────────────────────┘
                           │ Anthropic SDK
┌──────────────────────────▼──────────────────────────┐
│                  Agent Pipeline                     │
│                                                     │
│  1. Research Agent   → extracts JSON fact-sheet     │
│  2. Copywriter Agent → generates blog/social/email  │
│  3. Editor Agent     → hallucination + tone audit   │
│       └── rejected? → Regen endpoint → Copywriter   │
└─────────────────────────────────────────────────────┘
```

### Key design decisions

- **Server-Sent Events (SSE)** for the pipeline stream — gives the frontend real-time agent logs and incremental data as each agent completes, without WebSocket complexity.
- **Agents as pure async functions** — each agent is a self-contained module with its own system prompt. Swapping a model or prompt is a single-file change.
- **Zustand** for frontend state — the entire pipeline state lives in one store, making the UI fully reactive with no prop drilling.
- **Pydantic models** for all data shapes — all agent outputs are validated at the boundary, so bad API responses fail fast with a clear error.

---

## Project structure

```
acf/
├── backend/
│   ├── app/
│   │   ├── agents/
│   │   │   ├── research.py       # Agent 1 — fact extraction
│   │   │   ├── copywriter.py     # Agent 2 — content generation + regen
│   │   │   └── editor.py         # Agent 3 — QC and hallucination check
│   │   ├── api/
│   │   │   ├── pipeline.py       # SSE stream + regen endpoint
│   │   │   └── health.py         # Health check
│   │   ├── core/
│   │   │   ├── config.py         # Settings from environment variables
│   │   │   ├── client.py         # Anthropic client singleton
│   │   │   └── models.py         # Pydantic models for all data shapes
│   │   └── main.py               # FastAPI app + CORS middleware
│   ├── main.py                   # Uvicorn entry point
│   ├── requirements.txt
│   ├── Procfile                  # For Railway/Render
│   └── .env.example
│
└── frontend/
    ├── src/
    │   ├── components/
    │   │   ├── AgentCard.tsx     # Agent status card
    │   │   ├── AgentLog.tsx      # Live scrolling log
    │   │   ├── FactSheetPanel.tsx
    │   │   └── OutputCard.tsx    # Content piece with copy/regen
    │   ├── hooks/
    │   │   └── usePipeline.ts    # SSE stream → store bridge
    │   ├── pages/
    │   │   ├── UploadPage.tsx    # Step 1 — paste source doc
    │   │   └── PipelinePage.tsx  # Step 2 — live dashboard
    │   ├── services/
    │   │   └── api.ts            # All backend calls
    │   ├── store/
    │   │   └── pipelineStore.ts  # Zustand global state
    │   ├── types/
    │   │   └── index.ts          # Shared TypeScript types
    │   └── App.tsx
    ├── vercel.json
    └── .env.example
```

---

## Local development

### 1. Clone the repo

```bash
git clone https://github.com/your-username/autonomous-content-factory.git
cd autonomous-content-factory
```

### 2. Backend setup

```bash
cd backend
python -m venv .venv
source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env
# Edit .env and paste your Anthropic API key
python main.py
# API running at http://localhost:8000
# Interactive docs at http://localhost:8000/docs
```

### 3. Frontend setup

```bash
cd frontend
npm install
cp .env.example .env.local
npm run dev
# App running at http://localhost:5173
```

---

## Deployment

### Backend → Railway

1. Push repo to GitHub
2. Railway → New Project → Deploy from GitHub repo
3. Set Root Directory to `backend`
4. Add environment variables:
   ```
   ANTHROPIC_API_KEY=sk-ant-...
   MODEL=claude-opus-4-5
   CORS_ORIGINS=["https://your-app.vercel.app"]
   ```
5. Railway auto-detects the Procfile and deploys

### Backend → Render (alternative)

1. Render → New Web Service → Connect GitHub repo
2. Root Directory: `backend`
3. Build Command: `pip install -r requirements.txt`
4. Start Command: `uvicorn app.main:app --host 0.0.0.0 --port $PORT`
5. Add same environment variables

### Frontend → Vercel

1. Vercel → New Project → Import GitHub repo
2. Root Directory: `frontend`
3. Add environment variable: `VITE_API_URL=https://your-backend.up.railway.app`
4. Deploy

### Final step

After frontend is live, update `CORS_ORIGINS` in your backend deployment to include your Vercel URL.

---

## API reference

### `POST /api/pipeline/run`
Streams the agent pipeline as Server-Sent Events.

**Request:** `{ "source": "string" }`

**SSE event types:**

| Event | Data |
|---|---|
| `log` | Agent message (no data payload) |
| `fact_sheet` | `{ fact_sheet: FactSheet }` |
| `drafts` | `{ drafts: Drafts }` |
| `verdict` | `{ verdict: EditorVerdict }` |
| `done` | Pipeline complete |
| `error` | Error message |

### `POST /api/pipeline/regen`
Regenerates one content piece based on editor feedback.

**Request:** `{ "fact_sheet": {...}, "feedback": "string", "content_type": "blog|social|email" }`

**Response:** `{ "ok": true, "content": "string" }`

### `GET /health`
**Response:** `{ "status": "ok" }`

---

## Environment variables

### Backend (`backend/.env`)

| Variable | Required | Description |
|---|---|---|
| `ANTHROPIC_API_KEY` | Yes | Your Anthropic API key from console.anthropic.com |
| `MODEL` | No | Claude model (default: `claude-opus-4-5`) |
| `CORS_ORIGINS` | No | JSON array of allowed frontend origins |

### Frontend (`frontend/.env.local`)

| Variable | Required | Description |
|---|---|---|
| `VITE_API_URL` | Yes | Backend base URL |
