# Giro frontend (React + TypeScript + Vite)

1. Edit `vite.config.ts` → set the proxy `target` to your API URL (see `launchSettings.json`).
2. `npm install && npm run dev` → http://localhost:5173
3. `npm run build` type-checks (`tsc --noEmit`) and builds.

Requests go through the Vite proxy, so no CORS setup is needed in the API during development.
