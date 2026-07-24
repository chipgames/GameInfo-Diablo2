import path from 'node:path';
import { readJson, writeJson, ensureDir } from './utils/io.js';
import { DATA_DIR, PUBLIC_DIR } from './utils/paths.js';
import { log } from './utils/log.js';

// 데이터 유형별 파일을 합쳐 경량 검색 색인을 생성한다.
// verified === false 초안은 색인에서 제외한다. (뉴스는 verified 개념 없이 포함)
const SOURCES = [
  { file: 'news.json', type: 'news', title: (i) => i.title },
  { file: 'runes.json', type: 'rune', title: (i) => i.name },
  { file: 'runewords.json', type: 'runeword', title: (i) => i.name },
  { file: 'recipes.json', type: 'recipe', title: (i) => i.name },
  { file: 'items.json', type: 'item', title: (i) => i.name },
  { file: 'guides.json', type: 'guide', title: (i) => i.title },
  { file: 'videos.json', type: 'video', title: (i) => i.title }
];

async function main() {
  const entries = [];

  for (const src of SOURCES) {
    let data;
    try {
      data = await readJson(path.join(DATA_DIR, src.file));
    } catch (err) {
      log.warn(`색인 생략(${src.file}): ${err.message}`);
      continue;
    }
    for (const item of data.items ?? []) {
      if (src.type !== 'news' && item.verified === false) continue;
      entries.push({
        id: item.id ?? `${src.type}-${item.key ?? item.slug ?? item.number}`,
        type: src.type,
        title: src.title(item) ?? '',
        nameEn: item.nameEn ?? null,
        aliases: item.aliases ?? [],
        tags: item.tags ?? [],
        url: item.url ?? null,
        slug: item.slug ?? item.key ?? null
      });
    }
  }

  const outDir = path.join(PUBLIC_DIR, 'data');
  await ensureDir(outDir);
  await writeJson(path.join(outDir, 'search-index.json'), {
    schemaVersion: '1.0.0',
    gameId: 'diablo-2-resurrected',
    generatedAt: new Date().toISOString(),
    count: entries.length,
    entries
  });

  log.info(`검색 색인 생성 완료 (${entries.length}건)`);
}

main().catch((err) => {
  log.error(err);
  process.exitCode = 1;
});
