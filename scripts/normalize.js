import { readJson, writeJson } from './utils/io.js';
import { dataPath } from './utils/paths.js';
import { normalizeUrl, toIsoUtc } from './utils/url.js';
import { log } from './utils/log.js';

// 뉴스 항목의 URL과 날짜 형식을 정규화한다. 기준정보(수기 검수)는 건드리지 않는다.
async function main() {
  const file = dataPath('news.json');
  const data = await readJson(file);
  let changed = 0;

  for (const item of data.items ?? []) {
    const url = normalizeUrl(item.url);
    if (url && url !== item.url) { item.url = url; changed++; }
    const pub = toIsoUtc(item.publishedAt);
    if (pub && pub !== item.publishedAt) { item.publishedAt = pub; changed++; }
    if (item.updatedAt) {
      const upd = toIsoUtc(item.updatedAt);
      if (upd && upd !== item.updatedAt) { item.updatedAt = upd; changed++; }
    }
  }

  await writeJson(file, data);
  log.info(`정규화 완료 (${changed}건 수정)`);
}

main().catch((err) => {
  log.error(err);
  process.exitCode = 1;
});
