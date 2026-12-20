# MARKETVERSE 3D

Original cooperative supermarket simulator for desktop and mobile browsers.

## Monorepo
- `client`: TypeScript, Vite and Three.js first-person game.
- `server`: Node.js and Colyseus authoritative multiplayer rooms (up to 6 players).
- `shared`: shared economy rules and a 300-product catalogue across 20 categories.

## Run locally
Node.js 20+: `npm install`, then in separate terminals run `npm run dev` and `npm run dev:server`.
Client: http://localhost:5173. Multiplayer server: port 2567.
Run checks with `npm run typecheck`, `npm test` and `npm run build`.

## Current gameplay
- First-person movement, keyboard and touch controls.
- Room-code co-op with remote player avatars and shared shop balance.
- AI shoppers enter, walk to shelves and join the checkout queue.
- Restock at the delivery box: $8 buys 6 units (up to 24 in stock).
- Serve a waiting customer at the till: one unit is sold for $12.
- HUD displays shared cash, available stock and customer count.

## Deploy to Render
A `render.yaml` Blueprint defines `marketverse-server` and `marketverse-client`.
In Render, create a new Blueprint Instance from this repository and apply the blueprint. If Render assigns a different server hostname, update `VITE_SERVER_URL` on the static client service to that hostname (with `wss://`) and redeploy the client.

## Next milestones
Product-specific shelf inventory, customer variety and needs, staff, shop upgrades, persistence, sound, richer 3D assets and deeper co-op tasks.

## Asset licenses
Prototype visuals are procedural Three.js geometry/materials and native browser APIs. No third-party art, models, textures or music are included. Dependencies retain their upstream open-source licenses.
