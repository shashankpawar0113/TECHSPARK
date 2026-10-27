import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = process.env.PORT || 3000;

const MIME_TYPES = {
  '.html': 'text/html; charset=UTF-8',
  '.css': 'text/css; charset=UTF-8',
  '.js': 'application/javascript; charset=UTF-8',
  '.mjs': 'application/javascript; charset=UTF-8',
  '.json': 'application/json; charset=UTF-8',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.mp4': 'video/mp4',
  '.webm': 'video/webm',
  '.woff': 'font/woff',
  '.woff2': 'font/woff2',
  '.ttf': 'font/ttf'
};

function resolveStaticFile(reqUrl) {
  const reqPath = decodeURI(reqUrl.split('?')[0]);
  const safePath = path.normalize(reqPath).replace(/^(\.\.[\/\\])+/, '');
  const cleanPath = safePath.replace(/^[/\\]+/, '');

  let targets = [];
  if (cleanPath === '' || cleanPath === '/') {
    // Default to planet-jumping portal, fallback to index.html
    targets = ['planet-jumping.html', 'index.html'];
  } else if (cleanPath === 'index.html') {
    targets = ['index.html', 'planet-jumping.html'];
  } else if (cleanPath === 'planet-jumping.html' || cleanPath === 'planet-jumping') {
    targets = ['planet-jumping.html', 'index.html'];
  } else {
    targets = [cleanPath];
    if (!path.extname(cleanPath)) {
      targets.push(cleanPath + '.html');
    }
  }

  const candidateRoots = [
    __dirname,
    process.cwd(),
    path.resolve('.'),
    path.resolve(__dirname, '..'),
    path.resolve(process.cwd(), '..'),
    path.resolve(__dirname, 'public'),
    path.resolve(process.cwd(), 'public')
  ];

  for (const root of candidateRoots) {
    if (!root) continue;
    for (const target of targets) {
      const candidate = path.join(root, target);
      try {
        if (fs.existsSync(candidate) && fs.statSync(candidate).isFile()) {
          return candidate;
        }
      } catch (e) {
        // Continue searching
      }
    }
  }

  return null;
}

const server = http.createServer((req, res) => {
  // Automatically redirect 127.0.0.1 to localhost so Firebase OAuth domain check passes
  const host = req.headers.host || '';
  if (host.startsWith('127.0.0.1')) {
    res.writeHead(302, { 'Location': `http://localhost:${PORT}${req.url}` });
    res.end();
    return;
  }

  // Add CORS headers for local development and Firebase OAuth
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  const filePath = resolveStaticFile(req.url);

  if (!filePath) {
    console.warn(`[Server] 404 Not Found: ${req.url} (CWD: ${process.cwd()}, __dirname: ${__dirname})`);
    res.writeHead(404, { 'Content-Type': 'text/html; charset=UTF-8' });
    res.end(`<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <title>404 — Destination Not Found</title>
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <style>
    body { background: #0a0908; color: #fff; font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif; display: flex; align-items: center; justify-content: center; height: 100vh; margin: 0; text-align: center; }
    .box { max-width: 480px; padding: 40px; border: 1px solid rgba(255,255,255,0.12); border-radius: 16px; background: rgba(255,255,255,0.03); backdrop-filter: blur(20px); }
    h1 { font-size: 48px; margin: 0 0 12px; font-weight: 300; letter-spacing: -0.02em; }
    p { color: rgba(255,255,255,0.65); line-height: 1.6; margin: 0 0 24px; font-size: 15px; }
    a { display: inline-block; padding: 12px 28px; background: #fff; color: #000; border-radius: 999px; text-decoration: none; font-weight: 600; font-size: 14px; transition: transform .2s ease; }
    a:hover { transform: scale(1.04); }
  </style>
</head>
<body>
  <div class="box">
    <h1>404</h1>
    <p>Orbit calibration failed. The requested page could not be located in this coordinate sector.</p>
    <a href="/">Launch Space Portal</a>
  </div>
</body>
</html>`);
    return;
  }

  fs.stat(filePath, (err, stats) => {
    if (err || !stats.isFile()) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=UTF-8' });
      res.end(`404 Not Found`);
      return;
    }

    const ext = path.extname(filePath).toLowerCase();
    const contentType = MIME_TYPES[ext] || 'application/octet-stream';

    // Handle video range streaming for mp4 and webm
    const range = req.headers.range;
    if (range && (ext === '.mp4' || ext === '.webm')) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stats.size - 1;
      const chunkSize = (end - start) + 1;
      const fileStream = fs.createReadStream(filePath, { start, end });

      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stats.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
        'Content-Type': contentType
      });
      fileStream.pipe(res);
      return;
    }

    res.writeHead(200, {
      'Content-Length': stats.size,
      'Content-Type': contentType,
      'Accept-Ranges': 'bytes',
      'Cache-Control': ext === '.html' ? 'no-cache' : 'public, max-age=86400'
    });
    fs.createReadStream(filePath).pipe(res);
  });
});

server.listen(PORT, () => {
  console.log(`\n====================================================`);
  console.log(`🚀 TechSpark Server running on port: ${PORT}`);
  console.log(`   Root: ${__dirname}`);
  console.log(`   CWD:  ${process.cwd()}`);
  console.log(`====================================================\n`);
});
