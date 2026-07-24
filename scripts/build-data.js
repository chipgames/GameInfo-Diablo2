import path from 'node:path';
import { readJson, writeJson, copyDir, ensureDir } from './utils/io.js';
import { DATA_DIR, PUBLIC_DIR, DATA_FILES, configPath, IMAGES_DIR } from './utils/paths.js';
import { log } from './utils/log.js';

// 검증된 데이터와 클라이언트에서 필요한 설정, 이미지를 public/으로 복사한다.
async function main() {
  const outData = path.join(PUBLIC_DIR, 'data');
  await ensureDir(outData);

  for (const file of Object.values(DATA_FILES)) {
    const data = await readJson(path.join(DATA_DIR, file));
    await writeJson(path.join(outData, file), data);
  }
  log.info(`데이터 복사 완료 (${Object.keys(DATA_FILES).length}개 파일)`);

  const outConfig = path.join(PUBLIC_DIR, 'config');
  await ensureDir(outConfig);
  for (const cfg of ['site.json', 'game.json', 'ads.json']) {
    await writeJson(path.join(outConfig, cfg), await readJson(configPath(cfg)));
  }
  log.info('클라이언트 설정 복사 완료 (site, game, ads)');

  await copyDir(IMAGES_DIR, path.join(PUBLIC_DIR, 'images'));
  log.info('이미지 복사 완료 (images/)');
}

main().catch((err) => {
  log.error(err);
  process.exitCode = 1;
});
