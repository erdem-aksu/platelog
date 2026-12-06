import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const apiDir = path.join(root, 'src', 'app', 'api');
const oauthRouteFiles = [
  path.join(root, 'src', 'app', '.well-known', '[...segments]', 'route.ts'),
  ...['authorize', 'register', 'revoke', 'token'].map((name) =>
    path.join(root, 'src', 'app', name, 'route.ts')
  ),
];
const routeBackupSuffix = '.pages-build-backup';
const serverRouteFiles = [];
const outDir = path.join(root, 'out');
const nextDir = path.join(root, '.next');

function collectRouteFiles(directory) {
  if (!fs.existsSync(directory)) return [];
  return fs.readdirSync(directory, { withFileTypes: true }).flatMap((entry) => {
    const entryPath = path.join(directory, entry.name);
    if (entry.isDirectory()) return collectRouteFiles(entryPath);
    return entry.isFile() && entry.name === 'route.ts' ? [entryPath] : [];
  });
}

serverRouteFiles.push(...collectRouteFiles(apiDir), ...oauthRouteFiles);
const movedRouteFiles = [];

try {
  for (const routeFile of serverRouteFiles) {
    const backupPath = `${routeFile}${routeBackupSuffix}`;
    if (fs.existsSync(backupPath)) {
      throw new Error(`Önceki yarım kalmış route yedeği bulundu: ${backupPath}. Lütfen kontrol edin.`);
    }
  }

  // Clean .next to prevent stale server-route type/manifest references during static export
  if (fs.existsSync(nextDir)) {
    fs.rmSync(nextDir, { recursive: true, force: true });
  }

  for (const routeFile of serverRouteFiles) {
    if (!fs.existsSync(routeFile)) continue;
    const backupPath = `${routeFile}${routeBackupSuffix}`;
    fs.renameSync(routeFile, backupPath);
    movedRouteFiles.push({ backupPath, routeFile });
  }

  const env = {
    ...process.env,
    NEXT_PUBLIC_STORAGE_MODE: 'browser',
    NEXT_STANDALONE: '0',
  };

  execSync('npx next build', {
    cwd: root,
    env,
    stdio: 'inherit',
  });

  if (fs.existsSync(outDir)) {
    fs.writeFileSync(path.join(outDir, '.nojekyll'), '', 'utf8');
  }
} finally {
  for (const { backupPath, routeFile } of movedRouteFiles.reverse()) {
    if (fs.existsSync(backupPath)) {
      fs.renameSync(backupPath, routeFile);
    }
  }
}
