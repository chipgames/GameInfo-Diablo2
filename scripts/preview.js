import http from 'node:http';
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { PUBLIC_DIR, ROOT } from './utils/paths.js';
import { copyDir, ensureDir } from './utils/io.js';
import { log } from './utils/log.js';

const PORT = Number(process.env.PORT || 4173);
const BASE = '/GameInfo-Diablo2';
const SERVE_ROOT = path.join(ROOT, 'tmp-serve');
const SITE_ROOT = path.join(SERVE_ROOT, 'GameInfo-Diablo2');

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
  '.txt': 'text/plain; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.map': 'application/json; charset=utf-8'
};

async function prepare() {
  if (!fs.existsSync(PUBLIC_DIR)) {
    throw new Error('public/ 폴더가 없습니다. 먼저 npm run build 를 실행하세요.');
  }
  await fsp.rm(SERVE_ROOT, { recursive: true, force: true });
  await ensureDir(SITE_ROOT);
  await copyDir(PUBLIC_DIR, SITE_ROOT);
}

function resolveFile(urlPath) {
  let pathname = decodeURIComponent(urlPath.split('?')[0]);
  if (pathname === '/' || pathname === '') {
    return path.join(SERVE_ROOT, 'index-redirect.html');
  }
  if (pathname === BASE || pathname === `${BASE}/`) {
    pathname = `${BASE}/index.html`;
  }
  if (!pathname.startsWith(`${BASE}/`) && pathname !== BASE) {
    return null;
  }

  const rel = pathname.slice(BASE.length).replace(/^\/+/, '');
  let filePath = path.join(SITE_ROOT, rel);

  if (fs.existsSync(filePath) && fs.statSync(filePath).isDirectory()) {
    filePath = path.join(filePath, 'index.html');
  }
  if (!fs.existsSync(filePath) && !path.extname(filePath)) {
    const withHtml = `${filePath}.html`;
    if (fs.existsSync(withHtml)) filePath = withHtml;
  }
  return filePath;
}

function tryListen(server, port) {
  return new Promise((resolve, reject) => {
    const onError = (err) => {
      server.off('listening', onListening);
      reject(err);
    };
    const onListening = () => {
      server.off('error', onError);
      resolve(port);
    };
    server.once('error', onError);
    server.once('listening', onListening);
    server.listen(port);
  });
}

async function listen(server, startPort, maxTries = 20) {
  let port = startPort;
  for (let i = 0; i < maxTries; i++) {
    try {
      return await tryListen(server, port);
    } catch (err) {
      if (err?.code !== 'EADDRINUSE') throw err;
      log.warn(`포트 ${port} 사용 중 → ${port + 1} 시도`);
      await new Promise((resolve) => server.close(() => resolve()));
      port += 1;
    }
  }
  throw new Error(`${startPort}~${startPort + maxTries - 1} 포트가 모두 사용 중입니다.`);
}

async function main() {
  await prepare();

  // 루트 접속 시 프로젝트 경로로 안내
  await fsp.writeFile(
    path.join(SERVE_ROOT, 'index-redirect.html'),
    `<!DOCTYPE html><meta charset="utf-8"><meta http-equiv="refresh" content="0;url=${BASE}/"><p><a href="${BASE}/">사이트로 이동</a></p>\n`,
    'utf8'
  );

  const server = http.createServer((req, res) => {
    try {
      const filePath = resolveFile(req.url || '/');
      if (!filePath || !fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
        const notFound = path.join(SITE_ROOT, '404.html');
        const body = fs.existsSync(notFound)
          ? fs.readFileSync(notFound)
          : Buffer.from('404 Not Found');
        res.writeHead(404, { 'Content-Type': 'text/html; charset=utf-8' });
        res.end(body);
        return;
      }

      const ext = path.extname(filePath).toLowerCase();
      const type = MIME[ext] || 'application/octet-stream';
      res.writeHead(200, { 'Content-Type': type });
      fs.createReadStream(filePath).pipe(res);
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(String(err.message || err));
    }
  });

  const port = await listen(server, PORT);
  log.info(`미리보기: http://localhost:${port}${BASE}/`);
  log.info('종료: Ctrl+C');
}

main().catch((err) => {
  log.error(err.message || err);
  process.exitCode = 1;
});
