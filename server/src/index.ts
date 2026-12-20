import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';

// MARKETVERSE currently runs in local single-player mode.
// Do not attach Colyseus to this HTTP server: the browser client no longer
// uses multiplayer, and a second request listener was causing
// ERR_HTTP_HEADERS_SENT during startup/request handling.
const clientRoot = resolve(fileURLToPath(new URL('../../client/dist/', import.meta.url)));

const contentTypes: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
};

const http = createServer(async (req, res) => {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { allow: 'GET, HEAD' }).end('Method not allowed');
    return;
  }

  try {
    const pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://localhost').pathname);
    const relativePath = pathname === '/' ? 'index.html' : pathname.replace(/^\\/+/, '');
    let filePath = resolve(clientRoot, relativePath);

    if (filePath !== clientRoot && !filePath.startsWith(clientRoot + sep)) {
      res.writeHead(403).end('Forbidden');
      return;
    }

    let body: Buffer;
    try {
      body = await readFile(filePath);
    } catch {
      // Client-side routes fall back to the app shell; missing asset files do not.
      if (extname(pathname)) {
        res.writeHead(404).end('Not found');
        return;
      }
      filePath = resolve(clientRoot, 'index.html');
      body = await readFile(filePath);
    }

    if (res.writableEnded || res.destroyed) return;
    res.writeHead(200, {
      'content-type': contentTypes[extname(filePath)] ?? 'application/octet-stream',
      'cache-control': extname(filePath) === '.html' ? 'no-cache' : 'public, max-age=3600',
    });
    res.end(req.method === 'HEAD' ? undefined : body);
  } catch {
    if (!res.headersSent && !res.destroyed) {
      res.writeHead(400).end('Bad request');
    }
  }
});

const port = Number(process.env.PORT ?? 2567);
http.listen(port, '0.0.0.0', () => {
  console.log(`MARKETVERSE 3D single-player server listening on port ${port}`);
});
