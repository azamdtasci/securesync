# SecureSync

A dashboard for monitoring DIY anti-theft devices (backpacks, luggage, bicycles, safes) that use vibration sensors. The sensor data is simulated in the browser, so no hardware is needed to try it.

## Features

- Arm and disarm devices with a PIN
- Live vibration chart with an adjustable threshold per device
- Siren, simulated SMS log and alert history when a device is triggered
- Device location map
- Login with Clerk, or a demo login when Clerk is not configured
- Data stored in Turso (libSQL) or a local SQLite file

## Tech stack

React 19, TypeScript, Vite, Tailwind CSS, Recharts, Express, libSQL/Turso, Clerk

## Run locally

Requires Node.js 20 or newer.

```bash
npm install
npm run dev
```

Open http://localhost:3000. With no configuration, the app uses the demo login and a local `securesync.db` file.

To use Clerk or Turso, copy `.env.example` to `.env` and fill in your own keys.

## Database

The tables are defined in [database/schema.sql](database/schema.sql). The server creates them on startup.

| Table | Purpose |
| --- | --- |
| `devices` | Registered devices, their settings and location |
| `alert_logs` | Vibration alerts for each device |

## Scripts

| Command | Description |
| --- | --- |
| `npm run dev` | Start the development server |
| `npm run build` | Build for production |
| `npm start` | Run the production build (set `NODE_ENV=production`) |
| `npm run lint` | Type check |

## Limitations

This is a prototype. The demo login accepts any password, and the API does not verify which user is making a request. Add server-side authentication before deploying it publicly.

## User guide

See [docs/SecureSync-User-Guide.pdf](docs/SecureSync-User-Guide.pdf).
