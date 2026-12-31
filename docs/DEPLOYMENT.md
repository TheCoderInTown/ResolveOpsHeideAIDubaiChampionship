# Deployment

Release: `v1.0.0`

Repository: https://github.com/TheCoderInTown/ResolveOpsHeideAIDubaiChampionship

The app runs on a private server behind nginx, under `/resolveops/`, as a systemd service. Hermes redeploys it from the release tag. The first part of this file covers that server. The rest is general reference.

## Redeploy on the existing server

These steps keep the database, the nginx route and the systemd service. Replace names in capitals with the real values on the server.

### 1. Look before changing anything

```bash
systemctl list-units --type=service | grep -i resolve
systemctl cat SERVICE_NAME          # note WorkingDirectory, EnvironmentFile, User and ExecStart
node --version                      # must be 22.13 or later
cd APP_DIRECTORY && git status && git log --oneline -3
```

### 2. Back up

```bash
BACKUP=/var/backups/resolveops-$(date +%Y%m%d-%H%M%S)
sudo mkdir -p "$BACKUP" && sudo chmod 700 "$BACKUP"
sudo systemctl stop SERVICE_NAME
sudo cp -a /var/lib/resolveops/. "$BACKUP/data/"
sudo cp -a ENVIRONMENT_FILE "$BACKUP/environment"
git rev-parse HEAD | sudo tee "$BACKUP/previous-commit"
git diff HEAD | sudo tee "$BACKUP/server-changes.patch" > /dev/null
echo "$BACKUP"
```

Stop the service first, because recent SQLite data can sit in a separate `-wal` file.

### 3. Get the release

The path fixes made by hand on the server are now part of the code. Set them aside and do not reapply them.

```bash
git stash push --include-untracked -m "server changes before v1.0.0"
git fetch origin --tags
git checkout v1.0.0
```

Git ignores `.env`, so an environment file with that name stays in place. If the file has another name and sits inside the app directory, restore it from the backup.

### 4. Update the environment file

Keep every existing value that is not listed here.

| Variable | Value |
|---|---|
| `NODE_ENV` | `production` |
| `NEXT_PUBLIC_BASE_PATH` | `/resolveops` |
| `DEMO_PASSWORD` | a new, unique password |
| `JUDGE_PASSWORD` | a new, unique password, different from the demo one |
| `AI_API_KEY` | keep the key already there. Never print it |
| `AI_MODEL` | `gpt-6-luna` |
| `AI_BASE_URL` | `https://api.openai.com/v1` |
| `AI_DAILY_REQUEST_CAP` | `200` |
| `AI_SESSION_REQUEST_CAP` | `30` |
| `DATABASE_PATH` | `/var/lib/resolveops/resolve-ops.db` |
| `COOKIE_SECURE` | `false` until HTTPS works, then `true` |

- Sign-in stays off if a password is missing or is `replace-me`, `resolve-demo` or `judge-demo`.
- `SESSION_SECRET` is no longer used and can be removed.
- Do not keep `gpt-5.4-nano`. OpenAI shuts it down on 1 April 2027, before the finale.

### 5. Build and start

`NEXT_PUBLIC_BASE_PATH` must be set during the build **and** when the service runs.

```bash
npm ci --include=dev
NEXT_PUBLIC_BASE_PATH=/resolveops npm run build
sudo systemctl start SERVICE_NAME
sudo systemctl status SERVICE_NAME --no-pager
```

Run the commands as the user that owns the app directory. The service user needs write access to `/var/lib/resolveops`.

nginx must pass the full path through without removing `/resolveops`, and should send the visitor's address:

```nginx
location /resolveops/ {
    proxy_pass http://127.0.0.1:PORT;
    proxy_http_version 1.1;
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;
}
```

There is no path after the port in `proxy_pass`. If the route already works this way, leave it alone.

### 6. Check

```bash
curl -s http://SERVER_ADDRESS/resolveops/api/health/
```

Expect `"status":"ok"`, `"version":"1.0.0"`, `"basePath":"/resolveops"`, `"passwordsConfigured":true` and `"modelConfigured":true`. The commit must match `git rev-parse --short HEAD`.

Then check in a browser:

1. The new sign-in page loads. A wrong password shows a message.
2. The demo account opens the light dashboard with four simulated shipments.
3. **Run recovery agent** recommends Fujairah for three shipments and shows "0 queued".
4. After the run, the header says "AI model connected". If it says "AI model unavailable", run `journalctl -u SERVICE_NAME -n 50`. The line "the AI account has no credit" means credit must be added at OpenAI. The recovery still works without it.
5. Approving one draft shows "1 queued". Rejecting another leaves it at 1.
6. **Replay with withdrawn quote** recommends waiting for 24 days.
7. **Simulate AI outage**, **Play labelled recorded run** and **Reset demo** work.
8. `judge1` and `judge2` have separate data.
9. The dashboard does not scroll sideways at phone width.
10. **Sign out** returns to the sign-in page.

### 7. Roll back if a check fails

Use the backup folder printed in step 2.

```bash
sudo systemctl stop SERVICE_NAME
git checkout "$(sudo cat BACKUP/previous-commit)"
sudo cat BACKUP/server-changes.patch | git apply --allow-empty
sudo cp -a BACKUP/environment ENVIRONMENT_FILE
sudo rm -f /var/lib/resolveops/resolve-ops.db-wal /var/lib/resolveops/resolve-ops.db-shm
sudo cp -a BACKUP/data/. /var/lib/resolveops/
npm ci --include=dev && npm run build
sudo systemctl start SERVICE_NAME
```

If the earlier version also had untracked files, they are in `git stash list`.

## Turn on HTTPS

Do this once the domain's DNS points only to the server.

1. Issue a certificate, for example with `certbot --nginx`.
2. Redirect HTTP to HTTPS.
3. Set `COOKIE_SECURE=true` and restart the service. Doing this before HTTPS works breaks sign-in.
4. Change both passwords again, because the earlier ones travelled unencrypted.

## Fresh installation

```bash
git clone --branch v1.0.0 https://github.com/TheCoderInTown/ResolveOpsHeideAIDubaiChampionship.git
cd ResolveOpsHeideAIDubaiChampionship
cp .env.example .env    # then set both passwords, and NEXT_PUBLIC_BASE_PATH if needed
npm ci --include=dev
npm run build
npm run start
```

SQLite is part of Node.js, so no database server is needed. Keep `DATABASE_PATH` on persistent disk.

Docker files are included as an alternative. They have not been tested for this release.

```bash
docker build --build-arg NEXT_PUBLIC_BASE_PATH=/resolveops --build-arg APP_COMMIT=$(git rev-parse --short HEAD) -t resolve-ops .
docker run -d -p 3000:3000 --env-file .env -e NODE_ENV=production -e DATABASE_PATH=/data/resolve-ops.db -v resolve-ops-data:/data resolve-ops
```

## Costs

| Item | Price | Source, checked 31 December 2026 |
|---|---|---|
| gpt-6-luna | $0.10 per million input tokens, $0.50 per million output tokens | https://developers.openai.com/api/docs/models/gpt-6-luna |
| Small hosted web service, for comparison | $5 to $7 a month | https://docs.railway.com/pricing and https://render.com/pricing |

The app limits AI requests to 200 a day and 30 per sandbox. It cannot limit dollars. Set and enforce a monthly limit in the OpenAI account.

## Secrets

Real passwords and keys belong only in the server's environment file or a local `.env`. This repository is public. Never put them in Git, screenshots, guides or chat logs.
