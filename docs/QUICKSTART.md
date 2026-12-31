# Quick start

Status: ready for a local demonstration on this Windows computer.

All shipment data is simulated and labelled.

## What you need

- Windows with Node.js 22 or later. This project was built with Node.js 26.15.1.
- The project folder `c:\data\resolve_ops`, or a clone of `https://github.com/TheCoderInTown/ResolveOpsHeideAIDubaiChampionship.git`.

## Install and run

1. Open PowerShell in the project folder.
2. Copy the environment template if `.env` is missing:

```powershell
copy .env.example .env
```

3. Open `.env` and set local demo passwords. Do not reuse a real password.
4. Install and start:

```powershell
npm install
npm run setup
npm run reset
npm run dev
```

5. Open `http://localhost:3000`.
6. Sign in with the demo username and password from `.env`.

## First demonstration

1. Click **Run recovery agent**.
2. Read the agent workspace. It should find three affected shipments, reject the paused Sohar route, and flag documents that still name Jebel Ali.
3. Open a shipment to see the timeline, documents and route comparison.
4. Edit a draft if you want, then **Approve to simulated outbox** or **Reject**.
5. Click **Replay with withdrawn quote** to see the agent replan after the Fujairah option is withdrawn.
6. Click **Reset demo** to restore the starting scenario.

## Judge sandbox

Sign in with a username that starts with `judge` and the judge password from `.env`. Each judge username opens a separate copy of the simulated data.

## If the live AI model is unavailable

Leave `AI_API_KEY` blank to use the labelled tool planner. If a live model is configured and fails, the app says so and offers **Play labelled recorded run**. The recorded run uses the same tools and still requires approval.

## Tests

```powershell
npm test
```

## Stop

In the PowerShell window running the app, press `Ctrl+C`.
