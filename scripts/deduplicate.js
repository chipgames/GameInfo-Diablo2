import { readJson, writeJson } from './utils/io.js';
import { dataPath } from './utils/paths.js';
import { log } from './utils/log.js';

// 뉴스 항목을 URL 기준으로 중복 제거한다.
async function main() {
  const file = dataPath('news.json');
  const data = await readJson(file);

  const byUrl = new Map();
  for (const item of data.items ?? []) {
    byUrl.set(item.url, { ...byUrl.get(item.url), ...item });
  }
  const before = data.items?.length ?? 0;
  data.items = [...byUrl.values()].sort(
    (a, b) => new Date(b.publishedAt) - new Date(a.publishedAt)
  );

  await writeJson(file, data);
  log.info(`중복 제거 완료 (${before} → ${data.items.length})`);
}

main().catch((err) => {
  log.error(err);
  process.exitCode = 1;
});
