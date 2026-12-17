import { execFileSync, spawn, type ChildProcess } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { extname, join, resolve } from 'node:path';
import { BROWSER_URL, SERVER_URL } from './urls';

const MIME: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript',
  '.css': 'text/css',
  '.json': 'application/json',
  '.txt': 'text/plain',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.woff2': 'font/woff2',
};

/** Serves the static export the way GitHub Pages does. */
async function serveExport() {
  const root = resolve('out');
  if (!existsSync(join(root, 'index.html'))) throw new Error('out/ is missing, run `npm run build:pages` first');
  const server = createServer((req, res) => {
    let file = join(root, decodeURIComponent(new URL(req.url ?? '/', BROWSER_URL).pathname));
    if (existsSync(file) && statSync(file).isDirectory()) file = join(file, 'index.html');
    // A Windows build writes `__next.a/b.txt` where the client asks for `__next.a.b.txt`.
    if (!existsSync(file)) file = file.replace(/(__next\.[^.\\/]+)\.(.+)(\.txt)$/, (_, head, rest, ext) => join(head, ...rest.split('.')) + ext);
    const found = file.startsWith(root) && existsSync(file);
    if (!found) file = join(root, '404.html');
    res.writeHead(found ? 200 : 404, { 'Content-Type': MIME[extname(file)] ?? 'application/octet-stream' });
    res.end(readFileSync(file));
  });
  const { hostname, port } = new URL(BROWSER_URL);
  await new Promise<void>((done) => server.listen(Number(port), hostname, done));
  return server;
}

/** Runs the self-hosted app against a throwaway database. */
async function startDevServer(dir: string) {
  const { hostname, port } = new URL(SERVER_URL);
  const child = spawn(process.execPath, ['node_modules/next/dist/bin/next', 'dev', '-H', hostname, '-p', port], {
    env: {
      ...process.env,
      GYM_DB_PATH: join(dir, 'gym.db'),
      GYM_BACKUP_DIR: join(dir, 'backups'),
      NEXT_TELEMETRY_DISABLED: '1',
    },
    stdio: 'ignore',
  });

  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) throw new Error(`next dev exited with code ${child.exitCode} (is another dev server running?)`);
    try {
      if ((await fetch(`${SERVER_URL}/api/profiles`)).ok) return child;
    } catch {
      // server not up yet
    }
    await new Promise((r) => setTimeout(r, 500));
  }
  stop(child);
  throw new Error('next dev did not become ready in time');
}

function stop(child: ChildProcess) {
  if (!child.pid) return;
  try {
    if (process.platform === 'win32') execFileSync('taskkill', ['/pid', String(child.pid), '/T', '/F'], { stdio: 'ignore' });
    else child.kill('SIGKILL');
  } catch {
    // already gone
  }
}

export default async function globalSetup() {
  const staticServer = await serveExport();
  const dir = mkdtempSync(join(tmpdir(), 'platelog-smoke-'));
  const devServer = await startDevServer(dir);

  return async () => {
    stop(devServer);
    staticServer.closeAllConnections();
    staticServer.close();
    try {
      rmSync(dir, { recursive: true, force: true });
    } catch {
      // the database can stay locked briefly on Windows
    }
  };
}
