# Quick start

For running the app on a Windows computer. All shipment data is simulated. The two-page version is [pdf/quickstart.pdf](pdf/quickstart.pdf).

## Install

You need Node.js 22.13 or later. In PowerShell, in the project folder:

```powershell
npm install
npm run setup
```

Setup creates `.env` if it is missing. Open it and replace both `replace-me` passwords with unique values. Sign-in stays off until you do.

## Start

```powershell
npm run dev
```

Open `http://localhost:3000` and sign in with `DEMO_USER` and `DEMO_PASSWORD` from `.env`. Press `Ctrl+C` to stop.

## First recovery

1. Click **Run recovery agent**.
2. Check that Fujairah is recommended for three shipments and Sohar is rejected.
3. Approve or reject a draft.
4. Click **Replay with withdrawn quote** to see the agent change its recommendation.
5. Click **Reset demo**.

## Judge access

Use any username that starts with `judge`, with `JUDGE_PASSWORD`. Every sign-in has its own data.

## AI model

Leave `AI_API_KEY` blank to use the built-in planner. To use the AI model, put a key in `.env` and restart. The OpenAI account needs credit.

## Tests

```powershell
npm test              # unit tests
npm run test:e2e      # browser tests. Stop npm run dev first
npm run check:model   # real AI model, costs a little money
```
