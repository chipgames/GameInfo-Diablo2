import path from 'node:path';
import { readJson, writeJson, ensureDir } from './utils/io.js';
import { DATA_DIR, PUBLIC_DIR } from './utils/paths.js';
import { log } from './utils/log.js';

// 데이터 유형별 파일을 합쳐 경량 검색 색인을 생성한다.
// 초안(verified===false)은 기본적으로 제외하되, 아이템은 전체 색인(인기 구분은 tags/popular).
const SOURCES = [
  { file: 'news.json', type: 'news', title: (i) => i.title },
  { file: 'runes.json', type: 'rune', title: (i) => i.name },
  { file: 'runewords.json', type: 'runeword', title: (i) => i.name },
  { file: 'recipes.json', type: 'recipe', title: (i) => i.name },
  { file: 'items.json', type: 'item', title: (i) => i.name, includeUnverified: true },
  { file: 'guides.json', type: 'guide', title: (i) => i.title },
  { file: 'videos.json', type: 'video', title: (i) => i.titleKo || i.title }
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
      if (src.type !== 'news' && item.verified === false && !src.includeUnverified) continue;
      const tags = [...(item.tags ?? [])];
      if (item.popular) tags.push('인기');
      entries.push({
        id: item.id ?? `${src.type}-${item.key ?? item.slug ?? item.number}`,
        type: src.type,
        title: src.title(item) ?? '',
        nameEn: item.nameEn ?? null,
        aliases: item.aliases ?? [],
        tags,
        popular: Boolean(item.popular) || undefined,
        url:
          item.url ??
          (src.type === 'guide' && item.slug ? `guides/#${item.slug}` : null),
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
