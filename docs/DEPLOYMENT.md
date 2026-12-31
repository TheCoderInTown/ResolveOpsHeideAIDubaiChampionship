# Deployment

Status: source is on GitHub. Hosting is not live. Do not create a paid host, set a spending cap, or publish a public URL until Heidi approves spend.

Repository: https://github.com/TheCoderInTown/ResolveOpsHeideAIDubaiChampionship

Branch: `main`

## Current position

The application builds and runs locally. Martin approved publishing this repository so a deploy agent can clone it. No hosting account has been created from this project.

## Prices checked on 31 December 2026

These are public list prices, not invoices.

| Item | Price | Source |
|---|---|---|
| Railway Hobby | $5/month minimum, includes $5 usage. Volume storage $0.15/GB/month | https://docs.railway.com/pricing |
| Render starter web service | $7/month for 0.5 CPU and 512 MB. Disk $0.25/GB/month | https://render.com/pricing |
| Fly.io shared-cpu-1x 512 MB | about $3.69/month in the lowest-price regions, plus volume $0.15/GB/month | https://docs.fly.io/about/pricing |
| OpenAI gpt-5.4-nano | $0.20 / 1M input tokens, $1.25 / 1M output tokens | public API price trackers,  December 2026 |
| OpenAI gpt-4.1-mini | $0.40 / 1M input tokens, $1.60 / 1M output tokens | public API price trackers, December 2026 |

Recommended starting point if approved: Railway Hobby or Render starter, SQLite on a persistent volume, `gpt-5.4-nano`, daily request cap 200, and a hard provider spending cap of $10 for the judging period.

A single recovery explanation is a small prompt. Even a few hundred judge runs should stay well below $10 if the cap is enforced.

## Required hosted behaviour

- Persistent storage for SQLite
- Environment variables from `.env.example`, with unique hosted passwords
- Judge test credentials
- Usage limits and a hard AI spending cap
- Access kept available through the championship, if Heidi proceeds
- HTTPS on the public URL
- The process must listen on `0.0.0.0` and the host `PORT`

## Hermes pull-and-deploy instructions

Give Hermes this repository URL and these steps. Hermes may clone, install, build and start the app. Hermes must not spend money, create a paid hosting account, or publish a public URL unless Heidi has approved that spend.

### 1. Clone

```bash
git clone https://github.com/TheCoderInTown/ResolveOpsHeideAIDubaiChampionship.git
cd ResolveOpsHeideAIDubaiChampionship
git checkout main
```

### 2. Set environment variables

Copy the template. Do not commit `.env`. Do not reuse local demo passwords on a hosted server.

```bash
cp .env.example .env
```

Set these values on the host, or in `.env` for a private server:

| Variable | Hosted value |
|---|---|
| `NODE_ENV` | `production` |
| `PORT` | the port the host provides, otherwise `3000` |
| `APP_URL` | the public `https://` URL after one exists |
| `SESSION_SECRET` | a long random string |
| `DEMO_USER` | `heidi` unless Heidi asks for another name |
| `DEMO_PASSWORD` | a unique hosted password |
| `JUDGE_USER_PREFIX` | `judge` |
| `JUDGE_PASSWORD` | a unique hosted judge password |
| `AI_PROVIDER` | `openai` |
| `AI_API_KEY` | leave blank unless Heidi approved AI spend |
| `AI_MODEL` | `gpt-5.4-nano` |
| `AI_BASE_URL` | `https://api.openai.com/v1` |
| `AI_MAX_TOKENS` | `2000` |
| `AI_DAILY_REQUEST_CAP` | `200` |
| `DATABASE_PATH` | a path on persistent disk, for example `/data/resolve-ops.db` |

If `AI_API_KEY` is blank, the labelled tool planner runs. That is enough for a first hosted check.

If `DEMO_PASSWORD` or `JUDGE_PASSWORD` is missing, the app falls back to built-in demo defaults. Hosted deploys must set unique passwords.

### 3. Node.js deploy

Use Node.js 22 or later. Node.js 26 is the version used to build this project.

```bash
npm ci
npm run build
npm run start
```

`npm run start` serves the production build. SQLite is created on first use. The first successful login seeds that session with the labelled synthetic demo data.

Keep `DATABASE_PATH` on persistent disk. A restart without persistent disk loses sessions and demo state.

### 4. Docker deploy

```bash
docker build -t resolve-ops .
docker run --rm -p 3000:3000 \
  --env-file .env \
  -e NODE_ENV=production \
  -e DATABASE_PATH=/data/resolve-ops.db \
  -v resolve-ops-data:/data \
  resolve-ops
```

The image does not contain `.env` or the local SQLite file. Mount a volume at `/data`.

### 5. Verify

1. Open the app URL.
2. Sign in with `DEMO_USER` and `DEMO_PASSWORD`.
3. Confirm the dashboard says the shipment data is simulated.
4. Click **Run recovery agent**.
5. Confirm a person must approve a draft before it enters the simulated outbox.
6. Sign in as `judge1` with `JUDGE_PASSWORD` and confirm that session is separate.

Do not submit anything to the competition portal from the deploy agent.

## Copy-paste prompt for Hermes

```text
Clone https://github.com/TheCoderInTown/ResolveOpsHeideAIDubaiChampionship.git on branch main.
Follow docs/DEPLOYMENT.md.
Use Node.js 22 or later, or the included Dockerfile.
Copy .env.example to .env and set unique SESSION_SECRET, DEMO_PASSWORD and JUDGE_PASSWORD.
Keep DATABASE_PATH on persistent disk.
Leave AI_API_KEY blank unless I have approved AI spend.
Do not commit .env or any secret.
Do not create a paid host, spend money, or publish a public URL unless I confirm that approval.
Do not fill, save, upload or submit anything on the competition portal.
After start, verify login, the labelled simulated dashboard, one recovery run, and the approval gate.
Report the local or approved hosted URL, the Node or Docker method used, and any error output.
```

## Rollback

Keep the previous Git commit or tag and a copy of the SQLite file before any hosted change.

To roll back a Node deploy:

```bash
git fetch origin
git checkout <previous-commit>
npm ci
npm run build
npm run start
```

Restore the matching SQLite backup if the schema or demo data changed.

## Secrets

Do not put production secrets in Git, screenshots, the handbook or chat logs.

`.env`, `data/*.db` and local browser profiles stay out of Git.
