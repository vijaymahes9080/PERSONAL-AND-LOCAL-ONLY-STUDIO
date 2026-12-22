import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { spawn } from 'node:child_process';

const distDir = path.resolve(process.cwd(), 'dist');
const SUBPATH = '/PERSONAL-AND-LOCAL-ONLY-STUDIO';

const MIME = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.webmanifest': 'application/manifest+json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.webp': 'image/webp',
  '.wasm': 'application/wasm',
  '.onnx': 'application/octet-stream',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
};

function createStaticServer(prefix = '') {
  return http.createServer((req, res) => {
    const reqUrl = (req.url ?? '/').split('?')[0];
    let relPath = reqUrl;
    if (prefix) {
      if (relPath === prefix) {
        res.writeHead(302, { Location: `${prefix}/` });
        res.end();
        return;
      }
      if (!relPath.startsWith(`${prefix}/`)) {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
      relPath = relPath.slice(prefix.length);
    }
    if (relPath === '/' || relPath === '') relPath = '/index.html';

    const safePath = path.normalize(relPath).replace(/^(\.\.(\/|\\|$))+/, '');
    let filePath = path.join(distDir, safePath);
    if (!fs.existsSync(filePath) || fs.statSync(filePath).isDirectory()) {
      if (!path.extname(safePath)) {
        filePath = path.join(distDir, 'index.html');
      } else {
        res.writeHead(404);
        res.end('Not found');
        return;
      }
    }
    const ext = path.extname(filePath).toLowerCase();
    res.writeHead(200, {
      'Content-Type': MIME[ext] ?? 'application/octet-stream',
      'Cache-Control': filePath.endsWith('sw.js') ? 'no-cache' : 'public, max-age=300',
    });
    fs.createReadStream(filePath).pipe(res);
  });
}

async function listen(server, port) {
  return new Promise((resolve) => server.listen(port, '127.0.0.1', resolve));
}

async function main() {
  if (!fs.existsSync(path.join(distDir, 'index.html'))) {
    console.error('dist/index.html missing. Run npm run build first.');
    process.exit(1);
  }
  const s1 = createStaticServer('');
  const s2 = createStaticServer(SUBPATH);
  await listen(s1, 4173);
  await listen(s2, 4174);

  const args = process.argv.slice(2);
  const child =
    process.platform === 'win32'
      ? spawn(`npx.cmd playwright test ${args.join(' ')}`, { stdio: 'inherit', shell: true })
      : spawn('npx', ['playwright', 'test', ...args], { stdio: 'inherit' });

  const code = await new Promise((resolve) => {
    child.on('exit', (c) => resolve(c ?? 1));
    child.on('error', () => resolve(1));
  });

  s1.close();
  s2.close();
  process.exit(code);
}

main();
