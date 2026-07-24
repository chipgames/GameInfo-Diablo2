import fsp from 'node:fs/promises';
import { PUBLIC_DIR } from './paths.js';
import { log } from './log.js';

async function main() {
  await fsp.rm(PUBLIC_DIR, { recursive: true, force: true });
  await fsp.mkdir(PUBLIC_DIR, { recursive: true });
  log.info('cleaned public/');
}

main().catch((err) => {
  log.error(err);
  process.exitCode = 1;
});
