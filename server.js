const http = require('node:http');
const { URL } = require('node:url');
const path = require('node:path');
const { analyzeHtml, normalizeTargetUrl, fetchPageReport } = require('./src/report');

const PORT = process.env.PORT || 3000;
const PUBLIC_DIR = path.join(__dirname, 'public');

function sendJson(res, statusCode, payload) {
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Cache-Control': 'no-store'
  });
  res.end(JSON.stringify(payload));
}

function sendFile(res, filePath, contentType, fs) {
  fs.readFile(filePath, (error, data) => {
    if (error) {
      res.writeHead(404, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end('Not found');
      return;
    }

    res.writeHead(200, { 'Content-Type': contentType });
    res.end(data);
  });
}

function getContentType(filePath) {
  if (filePath.endsWith('.js')) return 'application/javascript; charset=utf-8';
  if (filePath.endsWith('.css')) return 'text/css; charset=utf-8';
  if (filePath.endsWith('.svg')) return 'image/svg+xml';
  return 'text/html; charset=utf-8';
}

async function readRequestBody(request) {
  return new Promise((resolve, reject) => {
    let raw = '';
    request.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 1_000_000) {
        reject(new Error('Request body too large'));
        request.destroy();
      }
    });
    request.on('end', () => resolve(raw));
    request.on('error', reject);
  });
}

function serveStatic(request, response, fs) {
  const requestUrl = new URL(request.url, `http://${request.headers.host}`);
  const pathname = requestUrl.pathname === '/' ? '/index.html' : requestUrl.pathname;
  const filePath = path.normalize(path.join(PUBLIC_DIR, pathname));
  if (!filePath.startsWith(PUBLIC_DIR)) {
    response.writeHead(400, { 'Content-Type': 'text/plain; charset=utf-8' });
    response.end('Bad request');
    return;
  }
  const contentType = getContentType(filePath);
  sendFile(response, filePath, contentType, fs);
}

async function handleAudit(request, response) {
  if (request.method !== 'POST') {
    sendJson(response, 405, { error: 'Method not allowed' });
    return;
  }

  try {
    const body = await readRequestBody(request);
    const parsed = JSON.parse(body || '{}');
    const target = normalizeTargetUrl(parsed.url);
    const result = await fetchPageReport(target);
    sendJson(response, 200, { ok: true, report: result });
  } catch (error) {
    const message = error && error.message ? error.message : 'Unknown error';
    const statusCode = /invalid url|url is required|unsupported protocol/i.test(message)
      ? 400
      : /timeout/i.test(message)
        ? 504
        : /non-html/i.test(message)
          ? 415
          : 500;
    sendJson(response, statusCode, {
      ok: false,
      error: message
    });
  }
}

const fs = require('node:fs');

function createServer() {
  return http.createServer(async (request, response) => {
    const requestUrl = new URL(request.url, `http://${request.headers.host}`);

    if (requestUrl.pathname === '/api/audit') {
      await handleAudit(request, response);
      return;
    }

    if (requestUrl.pathname.startsWith('/public/')) {
      const safePath = requestUrl.pathname.replace('/public/', '');
      const filePath = path.normalize(path.join(PUBLIC_DIR, safePath));
      return sendFile(response, filePath, getContentType(filePath), fs);
    }

    return serveStatic(request, response, fs);
  });
}

if (require.main === module) {
  createServer().listen(PORT, () => {
    console.log(`Page Pulse running on http://localhost:${PORT}`);
  });
}

module.exports = { analyzeHtml, normalizeTargetUrl, fetchPageReport, createServer };
