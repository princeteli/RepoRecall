# RepoRecall

**RepoRecall** is a full-stack AI-powered GitHub repository organizer, recall assistant, and spaced-repetition revision coach. It syncs your public GitHub repositories, generates AI summaries from READMEs and metadata, lets you attach personal notes and tags, answers natural-language recall questions, and schedules folder-by-folder coding revisions so you never forget what you built.

---

## Key Features

- **Secure Authentication & GitHub OAuth 2.0**
  - Email/password registration and login (`bcrypt` hashing, normalized emails, rate limiting).
  - GitHub OAuth 2.0 via `passport-github2` with CSRF `state` cookie verification.
  - `httpOnly`, `SameSite=Lax`, `Secure` (production) JWT cookies + double-submit `X-CSRF-Token` protection.
  - AES-256-GCM encrypted GitHub `access_token` and `refresh_token` stored in MongoDB, with automatic token refresh on `401`.
- **GitHub Repo Sync & Management**
  - `POST /api/repos/sync` fetches all public repositories with pagination, handles GitHub rate limits (`403`/`429`), and upserts via `bulkWrite` (no duplicates).
  - `GET /api/repos` supports keyword search (escaped regex across `name`, `description`, `topics`), language filter, `saved=true` filter, sorting, and pagination.
  - `PATCH /api/repos/:id` saves personal `notes` and `tags` (preserved across repeated GitHub syncs).
  - Quick-save modal on card hover (`+ Add Repo`) and dedicated **Saved Repos** page.
- **AI Repository Summarizer**
  - `POST /api/repos/:id/summary` fetches the repo README, truncates input (`8000` chars), defends against prompt injection (`<README_DATA>` untrusted data delimiters), and generates a summary, `techStack`, and `mainFeatures`.
  - Caches summaries using `summarizedPushedAt` so unchanged repos do not trigger duplicate LLM calls.
- **AI Recall Search**
  - `POST /api/recall` searches the user's own `summary`, `notes`, and `tags` using a MongoDB `$text` index (`language_override: "textSearchLanguage"`), sends top matches to the LLM, and returns answers with repository links.
- **Spaced-Repetition Practice & Revision Coach**
  - Scans repository folders in natural numeric order (`day-1`, `day-2`, ..., `day-10`, ..., `day-30`) so no topic is skipped.
  - Prioritizes due revisions (`nextReviewAt <= now`) by **importance** (`high` / `medium` / `low`), **last score**, and **overdue duration**; otherwise advances to the next unstudied folder.
  - Generates detailed revision notes (5–7 notes), 2 conceptual questions, and 1 coding challenge, then grades submissions (`0–100`, `A+`–`D`) and schedules the next review interval.
  - Includes a built-in **Focus Timer** (`25m` / `50m` / `5m` break) and **Daily Reminder** browser notifications.
- **Performance & Optimization**
  - **Upstash Redis Caching** (`@upstash/redis` REST with TCP fallback and fail-open behavior) for repo lists, repo details, and recall queries, with automatic invalidation on mutations.
  - **Brotli Compression** on backend JSON responses (`zlib`) and pre-compressed `.br` static assets in Vite production builds.
  - **Query Optimization:** `.lean()` on read-only queries, `Promise.all` parallel file fetching, and compound MongoDB indexes.
  - **Frontend UX:** `400ms` debounced search (`useDebounce`), `IntersectionObserver` lazy-loaded images (`LazyImage`), client-side Canvas **WebP** avatar conversion (`convertImageToWebp`), Tailwind `animate-pulse` skeleton loaders, GSAP + `ScrollTrigger` animations, and responsive mobile navigation.

---

## Architecture

### Backend (`backend/`)
```text
backend/
├── config/         # MongoDB, Passport GitHub OAuth, Redis TCP fallback
├── controllers/    # user, repo, recall, practice controllers
├── lib/            # @upstash/redis REST client (Redis.fromEnv)
├── middleware/     # protect (cookie/Bearer), verifyCsrf, rateLimit, brotliCompression
├── models/         # User, Repo, PracticeSession, FolderProgress
├── routes/         # /api/users, /api/repos, /api/recall, /api/practice
├── tests/          # Node built-in test runner unit tests (22 tests)
├── utils/          # crypto (AES-256-GCM), cache, cookies, llm, keepAlive
├── Dockerfile
└── index.js
```

### Frontend (`frontend/` — 4-Layer Feature Architecture)
```text
frontend/src/
├── app/            # App, AppRoutes, AppProviders
├── features/
│   ├── auth/       # api/, state/, hooks/, components/, pages/
│   ├── repos/      # api/, state/, hooks/, components/, pages/
│   └── practice/   # api/, state/, hooks/, components/, pages/
└── shared/
    ├── api/        # Axios instance (withCredentials + X-CSRF-Token interceptor)
    ├── components/ # Navbar, LazyImage, Pagination, Skeleton
    ├── hooks/      # useDebounce
    └── utils/      # convertToWebp
```

**4-Layer Data Flow:**
1. **UI (`pages/`, `components/`):** Rendering and user events only; calls hooks exclusively (never Axios or Context directly).
2. **Hooks (`useAuth`, `useRepos`, `usePractice`):** Business logic, loading/error handling, toasts, and routing; connects UI with State and API.
3. **State (`*.context.jsx`):** Stores reactive state (`user`, `repos`, `sessions`, `loading`, `error`).
4. **API (`*.api.js`):** Pure Axios HTTP calls, no React code.

---

## API Endpoints

| Method | Endpoint | Auth | Description |
| :--- | :--- | :--- | :--- |
| `GET` | `/health` | Public | Health check (`{ status: "ok" }`) |
| `GET` | `/api/users/csrf-token` | Public | Issues `csrf_token` cookie |
| `POST` | `/api/users/register` | Public | Register user & set `httpOnly` cookie |
| `POST` | `/api/users/login` | Public | Login user & set `httpOnly` cookie |
| `POST` | `/api/users/logout` | Public | Clear auth & CSRF cookies |
| `GET` | `/api/users/github` | Public | Start GitHub OAuth with `state` cookie |
| `GET` | `/api/users/github/callback` | Public | Verify `state`, save encrypted tokens, redirect |
| `GET` | `/api/users/me` | Protected | Get authenticated user profile |
| `PATCH` | `/api/users/avatar` | Protected | Save WebP avatar (`data:image/webp;base64,...`) |
| `PATCH` | `/api/users/password` | Protected | Update or set password |
| `POST` | `/api/repos/sync` | Protected | Sync public GitHub repos (paginated upsert) |
| `GET` | `/api/repos` | Protected | List/search/filter/sort/paginate repos (`?saved=true`) |
| `GET` | `/api/repos/:id` | Protected | Get single repo (owner only) |
| `PATCH` | `/api/repos/:id` | Protected | Update personal `notes` and `tags` only |
| `POST` | `/api/repos/:id/summary` | Protected | Generate or reuse cached AI summary |
| `POST` | `/api/recall` | Protected | MongoDB `$text` search + LLM answer with repo links |
| `GET` | `/api/practice` | Protected | Paginated revision session history |
| `POST` | `/api/practice/:repoId/generate` | Protected | Generate spaced-repetition revision plan |
| `POST` | `/api/practice/:sessionId/submit` | Protected | Submit answers/code & get AI grade + next schedule |

---

## Environment Variables

### `backend/.env`
```env
PORT=5000
NODE_ENV=development
MONGO_URI=your_mongodb_connection_string
JWT_SECRET=your_jwt_secret
CLIENT_URL=http://localhost:5173

# GitHub OAuth
GITHUB_CLIENT_ID=your_github_client_id
GITHUB_CLIENT_SECRET=your_github_client_secret
GITHUB_CALLBACK_URL=http://localhost:5000/api/users/github/callback

# LLM (OpenAI-compatible: Gemini, Groq, OpenAI, or Ollama)
LLM_API_KEY=your_llm_api_key
LLM_BASE_URL=https://generativelanguage.googleapis.com/v1beta/openai
LLM_MODEL=gemini-3.5-flash-lite

# Upstash Redis (or local REDIS_URL)
UPSTASH_REDIS_REST_URL=your_upstash_rest_url
UPSTASH_REDIS_REST_TOKEN=your_upstash_rest_token
```

### `frontend/.env`
```env
VITE_API_URL=http://localhost:5000/api
```

---

## Local Development & Testing

```bash
# 1. Backend
cd backend
npm install
npm test        # Runs 22 unit tests across auth, repos, and recall
npm run dev     # Starts Express server on http://localhost:5000

# 2. Frontend
cd ../frontend
npm install
npm run dev     # Starts Vite dev server on http://localhost:5173
npm run build   # Builds dist/ + .br Brotli pre-compressed assets
```

---

## Docker & Render Deployment

### Run Locally with Docker Compose
```bash
docker compose up --build
```
- Frontend: `http://localhost:3000`
- Backend: `http://localhost:5000`

### Deploy to Render
1. Push the repository to GitHub (ensure `.env` is ignored via `.gitignore`).
2. In Render Dashboard, choose **New → Blueprint** and select this repository (`render.yaml` configures `reporecall-backend` via Docker and `reporecall-frontend` as a static site).
3. Configure the environment variables (`MONGO_URI`, `JWT_SECRET`, GitHub OAuth keys, `LLM_API_KEY`, Upstash Redis keys, `CLIENT_URL`, `GITHUB_CALLBACK_URL`, and `VITE_API_URL`).
4. **Keep-Alive Cron:** In production, `backend/utils/keepAlive.js` pings `/health` every **14 minutes** via `RENDER_EXTERNAL_URL` to prevent Render free-tier 15-minute spin-down. You can also add an external ping on `cron-job.org` targeting `https://<your-backend>.onrender.com/health` every 14 minutes.
