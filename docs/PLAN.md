# HyCube Solar Monitor -- Implementation Plan

## Requirements

1. **Data Collector** -- Poll the HyCube battery/solar system's local HTTP API on a schedule, collect realtime and historical readings (battery, grid, solar, inverter, home power), and persist them.
2. **AWS Database** -- Store all time-series data in a database hosted on AWS.
3. **Web Dashboard** -- A homepage to visualize current state and historical trends (power flows, battery SOC, solar production, grid consumption).
4. **Mobile App (future)** -- Extend to a native/hybrid app later.

## HyCube API Summary

Source: `API_Manual Schnittstelle HYCUBE Speicher.pdf`

| Endpoint | Purpose | Data |
|---|---|---|
| `/auth/` | Basic auth, returns token | token string |
| `/info/` | System info | controller, machine, serial, firmware |
| `/get_values/` | Realtime snapshot | Battery (C/P/V/I), Grid (P/V/f), Home_P, Inverter (P/V/I), Solar 1-4 (P/V/I), solar_total_P |
| `/day_val/?from=&to=` | Historical minute-by-minute for current day | Charger, Inverter, PV MPP trackers, Meters |

### Realtime values (`/get_values/`)

| Field | Meaning | Unit |
|---|---|---|
| Battery_C | Battery capacity | % |
| Battery_P | Battery power | W |
| Battery_V | Battery voltage | V |
| Battery_I | Battery current | A |
| Grid_P | Grid power | W |
| Grid_V | Grid voltage | V |
| Grid_f | Grid frequency | Hz |
| Home_P | Home consumption | W |
| Inv1_P / Inv1_V / Inv1_I | Inverter 1 | W / V / A |
| Solar1_P / Solar1_V / Solar1_I | Solar string 1 | W / V / A |
| solar2_P / solar2_V / solar2_I | Solar string 2 | W / V / A |
| solar_total_P | Total solar power | W |

### Historical values (`/day_val/`)

Keyed by timestamp (hh:mm:ss), includes per-minute readings for:
- Chg1_Bat (charger/battery): C, P, U, I
- Inv1_Grd (inverter 1 grid): I, P, U, f
- Inv1_PvMpp1 / Inv1_PvMpp2 (solar MPP trackers): I, P, U
- Inv2_Grd, Inv2_PvMpp1, Inv2_PvMpp2 (inverter 2, if present)
- Mtr1_P, Mtr2_P (meter readings)

## Tech Stack

| Layer | Choice | Why |
|---|---|---|
| Language | TypeScript (Node.js) | Shared across collector, API, and web frontend |
| Data Collector | Node.js service (cron-scheduled) | Runs locally on LAN (needs access to HyCube IP), pushes to AWS |
| Database | PostgreSQL on Amazon RDS (or Timestream) | Flexible SQL, good for dashboard queries and future app |
| Backend API | Express on Lambda/Fargate, or standalone | Serves data to the frontend |
| Web Frontend | Next.js | SSR, charting, easy path to PWA/mobile |
| Charts | Recharts or Tremor | Clean time-series visualizations |
| Mobile (future) | React Native / Expo | Shares logic with web app |

## Project Structure

```
myhycube/
├── docs/                # Documentation and API manual
├── collector/           # Data collection service (runs locally)
│   ├── src/
│   │   ├── hycube-client.ts    # HyCube API client
│   │   ├── collector.ts        # Polling logic
│   │   ├── db-writer.ts        # Writes to AWS
│   │   └── index.ts            # Entry point
│   ├── package.json
│   └── .env.example
├── api/                 # Backend API (deploys to AWS)
│   ├── src/
│   │   ├── routes/
│   │   ├── db.ts
│   │   └── index.ts
│   └── package.json
├── web/                 # Next.js dashboard
│   ├── src/
│   │   ├── app/
│   │   ├── components/
│   │   └── lib/
│   └── package.json
├── shared/              # Shared types and constants
│   └── types.ts
└── infra/               # AWS CDK or Terraform (optional)
```

## Implementation Phases

### Phase 1: Data Collector Service

- Node.js service running on the Raspberry Pi (same LAN as HyCube)
- Authenticates via `/auth/` (Basic auth, caches token)
- Polls `/get_values/` every 60 seconds for realtime data
- Polls `/day_val/` once daily (end of day) for full historical backfill
- **Local-first storage**: Writes every reading to a local SQLite database on the Pi first
- **Sync worker**: Background process checks for unsynced rows, pushes them to AWS Postgres, marks them as synced
- **Offline resilience**: If internet is down, readings accumulate locally and sync automatically when connectivity resumes
- Config via `.env`: HyCube IP, credentials, AWS credentials, poll interval

### Phase 2: AWS Database Setup

PostgreSQL on RDS:
- Table `readings`: `id`, `timestamp`, `battery_c`, `battery_p`, `battery_v`, `battery_i`, `grid_p`, `grid_v`, `grid_f`, `home_p`, `inv1_p`, `inv1_v`, `solar1_p`, `solar2_p`, `solar_total_p`, etc.
- Table `day_readings`: detailed minute-by-minute data from `day_val` endpoint
- Table `system_info`: `serial`, `controller`, `machine`, `firmware_version`
- Partition by month for query performance

### Phase 3: Backend API

REST API serving aggregated data to the frontend:
- `GET /api/current` -- latest reading
- `GET /api/history?from=&to=&resolution=` -- historical data with downsampling (minute/hour/day)
- `GET /api/system` -- system info
- `GET /api/stats/daily` -- daily energy totals (kWh produced, consumed, imported, exported)
- Auth: API key or simple JWT

### Phase 4: Web Dashboard (Homepage)

- Live overview: Battery SOC gauge, current solar production, grid import/export, home consumption
- Power flow diagram: animated arrows showing energy flow (solar -> battery -> home -> grid)
- Charts: today's power curves, battery SOC over time, 7-day/30-day energy bar charts
- Stats: today's production, self-consumption rate, autarky rate

### Phase 5: Mobile App (future)

- React Native / Expo wrapping the same API
- Push notifications (battery full, grid export threshold, etc.)

## Risks

| Severity | Risk |
|---|---|
| MEDIUM | HyCube API is local-only -- collector must run on the same LAN. Network outages cause data gaps. |
| LOW | `/day_val/` only returns current-day data -- collector must run daily to avoid losing historical detail. |
| LOW | Default credentials (hycube/hycube) -- change these and never commit them. |

## Decisions (Confirmed)

- **Database**: PostgreSQL on Amazon RDS
- **Collector hosting**: Raspberry Pi (on same LAN as HyCube)
- **Poll frequency**: Every 60 seconds
- **AWS account**: Exists
