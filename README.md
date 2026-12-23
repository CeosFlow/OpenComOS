# OpenComOS — Company OS

A personal Company OS layered on the [duskbot](https://github.com/DuskBotAI/duskbot) agent
runtime. One workspace over your agent team: rooms, agents, a delegation board and a complete
audit trail — original UI, English only, no fabricated data anywhere.

## What this repository is

```
OpenComOS = duskbot base (git remote `duskbot`) + apps/company-os + deploy/company-os overlay
```

The base stays upstream: you pull engine fixes, sandboxing and agent runtime updates from
DuskBotAI, and this repository carries only the Company OS layer on top.

## The Company OS layer (`apps/company-os`)

| Surface | What it does | Real boundary |
| --- | --- | --- |
| **Overview** | Agents, rooms and open tasks at a glance | Reads the live dusk API; shows an explicit "not connected" state — never demo data |
| **Rooms** | Multi-agent group chat: send a message, every agent in the room sees it | Real POST to `/api/groups/{id}/messages` through the dusk runtime |
| **Agents** | Every registered agent, its engine and owned tasks | Real GET `/api/bots` |
| **Tasks** | Human-owned delegation board (open → in progress → blocked → done) | Persisted on disk by the service; every change is audited |
| **Audit trail** | Append-only log of every runtime request and task change | `data/audit.jsonl`, refreshed live |

Typography: editorial serif (Source Serif 4, OFL, self-hosted via `@fontsource-variable/source-serif-4`)
for headings and brand; system sans for the working surface. No external font hotlinking.

## Run it (development)

```sh
# 1. the dusk agent runtime (from the repo root)
pnpm install
pnpm dusk                       # the harness server on 127.0.0.1:8799

# 2. the Company OS service (proxies /dusk-api/* to dusk, serves the page)
cd apps/company-os
npm install
npm run service                 # http://127.0.0.1:7490

# 3. the workspace UI (hot reload)
npm run dev                     # http://127.0.0.1:5290
```

The browser talks only to `127.0.0.1:7490`; the service forwards `/dusk-api/*` to the dusk
server, passing your session through. The dusk server's own pairing and permission model stays
in charge — the proxy adds nothing and strips nothing.

## Host it (Docker)

```sh
cp deploy/company-os.env.example deploy/company-os.env   # optional token
docker compose -f deploy/docker-compose.yml \
               -f deploy/docker-compose.company-os.yml \
               --env-file deploy/company-os.env up -d --build
```

The overlay keeps the stock dusk deployment (healthchecks, persistent data volume, Caddy TLS)
untouched and adds a non-root `company-os` container with its own healthcheck and volume.

## Honest limits (hackathon scope)

- Stripe/billing, code-execution sandboxing and the support widget are **not** in this
  increment — they were proposed and deliberately left out to keep the demo real and safe.
- Sending to a room requires the dusk server to be paired/signed-in; without a session the UI
  says so instead of pretending.
- Commercial use of the underlying duskbot base is restricted by its license — see below.

## License

The duskbot base is © dusk bot, licensed under the PolyForm Noncommercial License 1.0.0;
commercial use requires a separate license (https://dusk.bot/license). This notice must be
kept with any distribution. The `apps/company-os` layer added here is part of the same
combined work and inherits that license for the hackathon (noncommercial) use.

Required Notice: Copyright 2026 dusk bot. Commercial use requires a separate license: https://dusk.bot/license
