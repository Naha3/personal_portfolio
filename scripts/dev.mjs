/**
 * Local test server: serves the site and runs api/contact.js with the values in .env.
 * Start it with `npm start`. It is not used on Vercel.
 */
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { POST } from '../api/contact.js';

const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const port = Number(process.env.PORT) || 3000;
const types = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript; charset=utf-8',
  '.svg': 'image/svg+xml', '.png': 'image/png', '.jpg': 'image/jpeg', '.webp': 'image/webp', '.pdf': 'application/pdf'
};

http.createServer(async (req, res) => {
  const { pathname } = new URL(req.url, 'http://localhost');

  if (pathname === '/api/contact' && req.method === 'POST') {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 20000) { res.writeHead(413); return res.end(); }
      chunks.push(chunk);
    }
    const response = await POST(new Request('http://' + req.headers.host + pathname, {
      method: 'POST', headers: req.headers, body: Buffer.concat(chunks)
    }));
    res.writeHead(response.status, Object.fromEntries(response.headers));
    return res.end(await response.text());
  }

  let file;
  try {
    file = decodeURIComponent(pathname === '/' ? '/index.html' : pathname);
  } catch {
    res.writeHead(400);
    return res.end();
  }
  // never hand out .env or other hidden files, and stay inside the site folder
  const full = path.join(root, file);
  const type = types[path.extname(full)];
  if (!type || !full.startsWith(root + path.sep) || /[\\/]\.|[\\/](node_modules|api|scripts)[\\/]/.test(full.slice(root.length))) {
    res.writeHead(404);
    return res.end('Not found');
  }
  try {
    const body = await readFile(full);
    res.writeHead(200, { 'Content-Type': type });
    res.end(body);
  } catch {
    res.writeHead(404);
    res.end('Not found');
  }
}).listen(port, '127.0.0.1', () => console.log('Portfolio running at http://localhost:' + port));
