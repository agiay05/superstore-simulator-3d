import { Server } from '@colyseus/core';
import { WebSocketTransport } from '@colyseus/ws-transport';
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { StoreRoom } from './StoreRoom.js';

const clientRoot = resolve(fileURLToPath(new URL('../../client/dist/', import.meta.url)));
const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

const http = createServer(async (req, res) => {
  try {
    const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\\/+/, '');
    const filePath = resolve(clientRoot, relativePath);

    if (filePath !== clientRoot && !filePath.startsWith(clientRoot + sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }

    try {
      const body = await readFile(filePath);
      res.writeHead(200, {
        'content-type': contentTypes[extname(filePath)] ?? 'application/octet-stream',
        'cache-control': extname(filePath) === '.html' ? 'no-cache' : 'public, max-age=3600',
      });
      res.end(body);
      return;
    } catch {
      if (extname(pathname)) {
        res.writeHead(404).end('Not found');
        return;
      }
    }

    const index = await readFile(resolve(clientRoot, 'index.html'));
    res.writeHead(200, { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' });
    res.end(index);
  } catch {
    res.writeHead(400).end('Bad request');
  }
});

const server = new Server({ transport: new WebSocketTransport({ server: http }) });
server.define('store', StoreRoom).filterBy(['code']);
server.listen(Number(process.env.PORT ?? 2567)).then(() => console.log('MARKETVERSE 3D server and client online'));
