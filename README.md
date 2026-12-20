# MARKETVERSE 3D
Original cooperative supermarket simulator for desktop and mobile browsers.

## Monorepo
- client: TypeScript + Vite + Three.js
- server: Node.js + Colyseus authoritative rooms
- shared: protocol and economy rules

## Run
Node.js 20+: `npm install`, `npm run dev`, `npm run dev:server`, `npm test`, `npm run build`.
Client runs at http://localhost:5173; server at port 2567.

## Deploy
Deploy the server with Dockerfile to Render/Fly.io, expose port 2567. GitHub Actions deploys client/dist to Pages after pushing main. Set VITE_SERVER_URL to the deployed server.

## Asset licenses
Prototype visuals are procedural Three.js geometry/materials and native browser APIs. No third-party art, models, textures or music are included. Dependencies retain their upstream open-source licenses.

## Roadmap
Foundation and playable prototype are in place; authoritative multiplayer, content systems, staff, events, progression and polish are planned as incremental milestones.
