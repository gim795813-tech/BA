# BOUNCE ARENA Multiplayer (development)

Experimental 1v1, server-authoritative. Existing offline AI mode remains unchanged. No public server is configured yet. The Android release branch is not modified.

## Local test

From the repository root, run `cd multiplayer && npm install && npm test && npm start`. On the same computer open two tabs at `http://localhost:8080/`. Select 온라인 멀티플레이, create a room in one tab, join the 6-digit code in the other, select characters, and ready both. Use arrow keys and Z/X/C. The server hosts the same HTML as the APK.

## Online deployment

Use a persistent Node.js host supporting WebSockets. Run from the repository with `npm --prefix multiplayer install` and `npm --prefix multiplayer start`. Supply PORT via hosting environment. Terminate TLS at the host or reverse proxy and forward WebSocket upgrades on `/arena`. The APK requires `wss://<host>/arena` (no cleartext traffic). The room code is not a secure identity; this is a friend-test prototype with rate limits, room capacity and expiry, not a public ranked service. No database, login, reconnect or client prediction yet. Use a single server instance; in-memory room state cannot be shared between replicas. Test actual devices and real network conditions before releasing.

## Render deployment (free friend-test service)

The root render.yaml is prepared in development. Use a single Node Web Service linked to https://github.com/gim795813-tech/BA, branch main, repository root (leave Root Directory blank). Choose Free and Singapore. Build command: `npm --prefix multiplayer install --omit=dev && npm --prefix multiplayer test`. Start command: `npm --prefix multiplayer start`. Health check: `/health`. Set NODE_VERSION=22. No paid resources or database required. Auto-deploy only from main so development edits don't interrupt live games. Alternatively, use the root render.yaml when it is available in the selected Blueprint branch.

After successful deploy, open the service's actual HTTPS URL and /health. In APK v0.26 enter its actual WebSocket URL (`wss://<assigned-host>/arena`); no new APK is required just to enter this URL. Do not guess the hostname. Create and join from separate clients, verify matching state and disconnect/rematch. Render's free service may sleep after 15 idle minutes and take about a minute to wake; its free limits apply. Open the HTTPS URL first if needed, then connect. Do not use periodic artificial keepalive requests to bypass sleep.
