import http from 'http';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { sparkAIService } from './sparkai.js';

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
    path.resolve(__dirname, '..'), // Project root when running from server/
    process.cwd(),
    __dirname,
    path.resolve('.'),
    path.resolve(process.cwd(), 'public'),
    path.resolve(__dirname, '..', 'public')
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

function readJsonBody(req, maxBytes = 65536) {
  return new Promise((resolve, reject) => {
    let body = '';
    let bytes = 0;
    req.on('data', chunk => {
      bytes += chunk.length;
      if (bytes > maxBytes) {
        reject(new Error('Payload too large'));
        req.destroy();
        return;
      }
      body += chunk;
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (e) {
        reject(new Error('Invalid JSON in request body'));
      }
    });
    req.on('error', reject);
  });
}

async function handleSparkAIRoutes(req, res) {
  const url = new URL(req.url, `http://${req.headers.host || 'localhost'}`);
  const pathname = url.pathname;

  res.setHeader('Content-Type', 'application/json; charset=UTF-8');
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Health check
  if (pathname === '/api/sparkai/health' && req.method === 'GET') {
    res.writeHead(200, { 'Content-Type': 'application/json; charset=UTF-8' });
    res.end(JSON.stringify({ ok: true, health: sparkAIService.getHealth() }));
    return;
  }

  // Generate Roadmap
  if (pathname === '/api/sparkai/generate' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      if (!body.topic || typeof body.topic !== 'string' || !body.topic.trim()) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=UTF-8' });
        res.end(JSON.stringify({ ok: false, error: 'A valid topic or learning interest is required.' }));
        return;
      }

      const roadmap = await sparkAIService.generateRoadmap({
        topic: body.topic.trim().slice(0, 300),
        level: body.level || 'Beginner',
        goal: body.goal || 'Career preparation',
        dailyTime: body.dailyTime || '2 hours',
        priorKnowledge: body.priorKnowledge ? String(body.priorKnowledge).slice(0, 300) : 'None',
        timeframe: body.timeframe || 'Flexible'
      });

      res.writeHead(200, { 'Content-Type': 'application/json; charset=UTF-8' });
      res.end(JSON.stringify({ ok: true, roadmap }));
    } catch (err) {
      console.error('[Server] SparkAI generation failed:', err);
      res.writeHead(500, { 'Content-Type': 'application/json; charset=UTF-8' });
      res.end(JSON.stringify({ ok: false, error: err.message || 'Roadmap generation failed.' }));
    }
    return;
  }

  // Conversational Mentor Chat
  if (pathname === '/api/sparkai/chat' && req.method === 'POST') {
    try {
      const body = await readJsonBody(req);
      if (!body.message || typeof body.message !== 'string' || !body.message.trim()) {
        res.writeHead(400, { 'Content-Type': 'application/json; charset=UTF-8' });
        res.end(JSON.stringify({ ok: false, error: 'A valid message string is required.' }));
        return;
      }

      const chatResult = await sparkAIService.chatWithMentor({
        message: body.message.trim().slice(0, 1500),
        roadmapContext: body.roadmapContext || null,
        conversationHistory: Array.isArray(body.history) ? body.history : []
      });

      res.writeHead(200, { 'Content-Type': 'application/json; charset=UTF-8' });
      res.end(JSON.stringify({ ok: true, ...chatResult }));
    } catch (err) {
      console.error('[Server] SparkAI mentor chat failed:', err);
      res.writeHead(500, { 'Content-Type': 'application/json; charset=UTF-8' });
      res.end(JSON.stringify({ ok: false, error: err.message || 'Mentor response failed.' }));
    }
    return;
  }

  res.writeHead(404);
  res.end(JSON.stringify({ ok: false, error: `Endpoint ${pathname} not found.` }));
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
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, HEAD, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', '*');

  if (req.method === 'OPTIONS') {
    res.writeHead(204);
    res.end();
    return;
  }

  // Handle SparkAI API routes
  if (req.url.startsWith('/api/sparkai')) {
    handleSparkAIRoutes(req, res);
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

server.timeout = 180000;
server.keepAliveTimeout = 65000;
server.headersTimeout = 66000;

server.listen(PORT, () => {
  console.log(`\n====================================================`);
  console.log(`🚀 TechSpark Server running on port: ${PORT}`);
  console.log(`   Project Root: ${path.resolve(__dirname, '..')}`);
  console.log(`   CWD:          ${process.cwd()}`);
  console.log(`====================================================\n`);
});
