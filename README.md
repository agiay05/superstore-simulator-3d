# MARKETVERSE 3D

Original cooperative supermarket simulator for desktop and mobile browsers.

## Monorepo
- `client`: TypeScript, Vite and Three.js first-person game.
- `server`: Node.js and Colyseus multiplayer rooms (up to 6 players).
- `shared`: shared economy rules and product catalogue (300 products / 20 categories).

## Run locally
Node.js 20+: `npm install`, then in separate terminals run `npm run dev` and `npm run dev:server`.
Client: http://localhost:5173. Multiplayer server: port 2567.
Run checks with `npm run typecheck`, `npm test` and `npm run build`.

## Deploy to Render
A `render.yaml` Blueprint defines two services: `marketverse-server` and `marketverse-client`.
In Render, create a new Blueprint Instance from this repository and apply the blueprint. The client is configured to connect to `wss://marketverse-server.onrender.com`.
If Render assigns a different server hostname, update `VITE_SERVER_URL` on the static client service to that hostname (with `wss://`) and redeploy the client.

## Current playable systems
- First-person movement, keyboard and touch controls.
- Stock a shelf from a delivery box and complete a checkout.
- Shared cash balance and remote player avatars in room-code sessions.
- Procedural Three.js shop environment and product catalogue foundation.

## Next milestones
Customer AI, expanded shelf inventory, staff, shop upgrades, persistence, sound, richer 3D assets and deeper co-op tasks.

## Asset licenses
Prototype visuals are procedural Three.js geometry/materials and native browser APIs. No third-party art, models, textures or music are included. Dependencies retain their upstream open-source licenses.
