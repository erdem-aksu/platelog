import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const root = process.cwd();
const apiDir = path.join(root, 'src', 'app', 'api');
const backupDir = path.join(root, '._tmp_api_backup');
const oauthRouteFiles = [
  path.join(root, 'src', 'app', '.well-known', '[...segments]', 'route.ts'),
  ...['authorize', 'register', 'revoke', 'token'].map((name) =>
    path.join(root, 'src', 'app', name, 'route.ts')
  ),
];
const oauthRouteBackupSuffix = '.pages-build-backup';
const outDir = path.join(root, 'out');
const nextDir = path.join(root, '.next');

let movedApi = false;
const movedOAuthRoutes = [];

try {
  if (fs.existsSync(backupDir)) {
    throw new Error(`Önceki yarım kalmış yedek klasörü bulundu: ${backupDir}. Lütfen kontrol edin.`);
  }
  for (const routeFile of oauthRouteFiles) {
    const backupPath = `${routeFile}${oauthRouteBackupSuffix}`;
    if (fs.existsSync(backupPath)) {
      throw new Error(`Önceki yarım kalmış OAuth route yedeği bulundu: ${backupPath}. Lütfen kontrol edin.`);
    }
  }

  // Clean .next to prevent stale server-route type/manifest references during static export
  if (fs.existsSync(nextDir)) {
    fs.rmSync(nextDir, { recursive: true, force: true });
  }

  if (fs.existsSync(apiDir)) {
    fs.renameSync(apiDir, backupDir);
    movedApi = true;
  }

  for (const routeFile of oauthRouteFiles) {
    if (!fs.existsSync(routeFile)) continue;
    const backupPath = `${routeFile}${oauthRouteBackupSuffix}`;
    fs.renameSync(routeFile, backupPath);
    movedOAuthRoutes.push({ backupPath, routeFile });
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
  if (movedApi && fs.existsSync(backupDir)) {
    fs.renameSync(backupDir, apiDir);
  }
  for (const { backupPath, routeFile } of movedOAuthRoutes.reverse()) {
    if (fs.existsSync(backupPath)) {
      fs.renameSync(backupPath, routeFile);
    }
  }
}
