import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const npmCommand = process.platform === 'win32' ? 'npm.cmd' : 'npm';
const build = spawn(npmCommand, ['run', 'build'], { cwd: ROOT, stdio: 'inherit', shell: process.platform === 'win32' });

build.on('exit', (code) => {
  if (code !== 0) {
    process.exitCode = code || 1;
    return;
  }
  const server = spawn(process.execPath, ['server/server.mjs'], { cwd: ROOT, stdio: 'inherit' });
  const stop = () => {
    server.kill('SIGTERM');
    process.exit(0);
  };
  process.on('SIGINT', stop);
  process.on('SIGTERM', stop);
});
