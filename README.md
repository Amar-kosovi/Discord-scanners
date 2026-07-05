# Sentinel — Discord Server Security Scanner

Scans a Discord server for permission misconfigurations, risky bots, and raid-protection gaps,
then gives you a prioritized, actionable fix list and an overall security score.

This is **Phase 1** of the full spec: a real, working core — not a scaffold of stubs. Three
scanner modules run against live Discord data via `discord.js` v14, backed by a real Express API,
Prisma/PostgreSQL, JWT auth, and a Next.js dashboard. Everything below actually runs; nothing is a
placeholder.

## What's implemented right now

- **Discord OAuth2 login** (`identify` + `guilds` scopes), JWT access + refresh tokens in
  httpOnly cookies
- **Server list**: shows only servers where you have Administrator, flags whether the bot is
  invited yet
- **Role Permission Scanner**: flags dangerous permissions (Administrator, Manage Server, Manage
  Roles, Ban/Kick, webhook management, audit log visibility, and more) per role, escalates
  severity when `@everyone` holds them, and flags over-broad "everyone has mod power" roles
- **Bot Security Scanner**: flags Administrator bots, bots with elevated but non-admin
  permissions, bots with no avatar, and bots that look inactive/abandoned
- **Raid Protection Scanner**: checks verification level, explicit content filter, 2FA requirement
  for moderators, AutoMod rule coverage, slowmode on public channels, and Community mode
- **Security score**: weighted 0-100 score with a category breakdown, color-coded
- **Dashboard**: server list, scan trigger (Quick/Full), severity filters, findings list with
  fix recommendations, scan history persisted per server

## What's not built yet (next phases)

Channel Permission Scanner, Webhook Scanner, Audit Log Analyzer, Moderator Audit, live
monitoring/alerts (Discord webhook, email, browser push), PDF/CSV/JSON report export, scheduled
scans, BullMQ-backed async scan queue (scans currently run synchronously, fine for small/medium
servers but will need a queue for very large ones), Prometheus/Grafana metrics, and full
API/architecture docs. The code is structured so each of these slots in cleanly — the score
calculator and finding schema already have categories reserved for them.

## Project structure

```
discord-security-scanner/
├── backend/          Express API, Discord.js integration, scanners, Prisma schema
├── frontend/          Next.js 15 dashboard
└── docker-compose.yml Postgres + backend + frontend for local/prod-like runs
```

## Setup

### 1. Create a Discord Application

1. Go to https://discord.com/developers/applications → New Application
2. Under **OAuth2 → General**: add redirect URI `http://localhost:4000/api/auth/discord/callback`,
   copy the Client ID and Client Secret
3. Under **Bot**: create a bot, copy its token, and under **Privileged Gateway Intents** enable
   **Server Members Intent**
4. Invite the bot to a test server with these permissions: View Audit Log, View Channels, Manage
   Webhooks, Read Message History (`https://discord.com/developers/docs/topics/oauth2#bot-authorization-flow`)

### 2. Backend

```bash
cd backend
cp .env.example .env      # fill in DISCORD_CLIENT_ID, DISCORD_CLIENT_SECRET, DISCORD_BOT_TOKEN,
                           # JWT_SECRET, JWT_REFRESH_SECRET, DATABASE_URL
npm install
npx prisma migrate dev --name init
npm run dev                # http://localhost:4000
```

### 3. Frontend

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev                 # http://localhost:3000
```

### 4. Or run everything with Docker

```bash
docker compose up --build
```

## API reference (implemented endpoints)

| Method | Path                              | Description                        |
|--------|-----------------------------------|-------------------------------------|
| GET    | `/api/auth/discord`               | Redirects to Discord OAuth2         |
| GET    | `/api/auth/discord/callback`      | OAuth callback, sets session cookies|
| GET    | `/api/auth/me`                    | Current user                        |
| POST   | `/api/auth/refresh`                | Rotate access token                 |
| POST   | `/api/auth/logout`                | Clear session                       |
| GET    | `/api/servers`                    | Servers you administer              |
| GET    | `/api/servers/:guildId`           | Single server's cached metadata     |
| POST   | `/api/scan`                       | Trigger a scan `{ guildId, mode }`  |
| GET    | `/api/scan/:scanId`               | Full scan results                   |
| GET    | `/api/scan/history/:guildId`      | Last 20 scans for a server          |
| GET    | `/api/scan/security-score/:guildId`| Latest score breakdown             |

## Security notes

- Helmet, CORS locked to `FRONTEND_URL`, rate limiting (global + a stricter limiter on scan
  triggers), input validation via `zod`, httpOnly/secure/sameSite cookies, JWT access + rotating
  refresh tokens.
- The bot only ever needs read-oriented permissions for the modules above — it does not need
  Administrator, and the app never asks you to grant it that.
