import { readJson, writeJson } from './utils/io.js';
import { configPath, dataPath } from './utils/paths.js';
import { normalizeUrl, toIsoUtc, stableId } from './utils/url.js';
import { log } from './utils/log.js';

const GAME_ID = 'diablo-2-resurrected';

async function fetchFeed(url, request) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), request.timeoutMs ?? 15000);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { 'User-Agent': request.userAgent ?? 'ChipGames-GameInfo-Diablo2/1.0' }
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.text();
  } finally {
    clearTimeout(timeout);
  }
}

// 매우 단순한 RSS/Atom 항목 추출기. 본문 HTML은 저장하지 않고 제목/링크/날짜만 취한다.
function parseFeedItems(xml, source) {
  const items = [];
  const blocks = xml.match(/<(item|entry)[\s\S]*?<\/(item|entry)>/g) ?? [];
  for (const block of blocks) {
    const title = decode(pick(block, 'title'));
    let link = pick(block, 'link');
    const linkHref = block.match(/<link[^>]*href="([^"]+)"/i);
    if ((!link || link.trim() === '') && linkHref) link = linkHref[1];
    const dateRaw = pick(block, 'pubDate') || pick(block, 'published') || pick(block, 'updated');

    const url = normalizeUrl((link || '').trim());
    if (!title || !url) continue;

    const publishedAt = toIsoUtc(dateRaw) ?? null;
    if (!publishedAt) continue;

    items.push({
      id: stableId(source.id, url),
      gameId: GAME_ID,
      type: 'news',
      category: 'news',
      title: title.trim(),
      publishedAt,
      updatedAt: null,
      url,
      thumbnail: null,
      source: { id: source.id, name: source.name, url: source.siteUrl ?? source.url },
      tags: [],
      featured: false
    });
  }
  return items;
}

function pick(block, tag) {
  const m = block.match(new RegExp(`<${tag}[^>]*>([\\s\\S]*?)<\\/${tag}>`, 'i'));
  if (!m) return '';
  return m[1].replace(/<!\[CDATA\[([\s\S]*?)\]\]>/g, '$1').trim();
}

function decode(s) {
  return (s || '')
    .replace(/&lt;/g, '<').replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'")
    .replace(/&amp;/g, '&');
}

async function main() {
  const sources = await readJson(configPath('sources.json'));
  const outPath = dataPath('news.json');

  let existing = { schemaVersion: '1.0.0', gameId: GAME_ID, type: 'news', generatedAt: null, items: [] };
  try {
    existing = await readJson(outPath);
  } catch {
    log.warn('기존 news.json 없음. 새로 생성한다.');
  }

  const enabled = (sources.news?.sources ?? []).filter((s) => s.enabled);
  if (enabled.length === 0) {
    log.warn('활성화된 뉴스 출처가 없다. 기존 데이터를 보존한다.');
    return;
  }

  const request = sources.news?.request ?? {};
  const collected = [];
  let anySuccess = false;

  for (const source of enabled) {
    try {
      log.step(`동기화: ${source.name}`);
      const xml = await fetchFeed(source.url, request);
      const parsed = parseFeedItems(xml, source);
      log.info(`  수집 항목: ${parsed.length}`);
      collected.push(...parsed);
      anySuccess = true;
    } catch (err) {
      log.warn(`  출처 실패(${source.id}): ${err.message}`);
    }
  }

  if (!anySuccess) {
    log.warn('모든 출처 실패. 기존 news.json을 보존한다.');
    return;
  }

  const byUrl = new Map();
  for (const item of [...existing.items, ...collected]) {
    byUrl.set(item.url, { ...byUrl.get(item.url), ...item });
  }
  let merged = [...byUrl.values()];

  const retention = sources.news?.retention ?? {};
  merged.sort((a, b) => new Date(b.publishedAt) - new Date(a.publishedAt));
  if (retention.maxItems) merged = merged.slice(0, retention.maxItems);

  await writeJson(outPath, {
    schemaVersion: existing.schemaVersion ?? '1.0.0',
    gameId: GAME_ID,
    type: 'news',
    generatedAt: new Date().toISOString(),
    items: merged
  });

  log.info(`news.json 갱신 완료 (총 ${merged.length}건)`);
}

main().catch((err) => {
  log.error(err);
  process.exitCode = 1;
});
