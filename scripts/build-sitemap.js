import path from 'node:path';
import { readJson, writeText, ensureDir } from './utils/io.js';
import { PUBLIC_DIR, configPath } from './utils/paths.js';
import { log } from './utils/log.js';

const STATIC_PATHS = [
  { path: '', changefreq: 'daily', priority: '1.0' },
  { path: 'about/', changefreq: 'monthly', priority: '0.5' },
  { path: 'sources/', changefreq: 'monthly', priority: '0.5' },
  { path: 'privacy/', changefreq: 'yearly', priority: '0.3' },
  { path: 'terms/', changefreq: 'yearly', priority: '0.3' },
  { path: 'copyright/', changefreq: 'yearly', priority: '0.4' },
  { path: 'contact/', changefreq: 'yearly', priority: '0.4' },
  { path: 'runes/', changefreq: 'weekly', priority: '0.8' },
  { path: 'runewords/', changefreq: 'weekly', priority: '0.8' },
  { path: 'recipes/', changefreq: 'weekly', priority: '0.7' },
  { path: 'items/', changefreq: 'weekly', priority: '0.7' },
  { path: 'identify/', changefreq: 'monthly', priority: '0.6' },
  { path: 'guides/', changefreq: 'weekly', priority: '0.7' },
  { path: 'videos/', changefreq: 'weekly', priority: '0.6' }
];

async function main() {
  const site = await readJson(configPath('site.json'));
  const baseUrl = (site.url ?? '').replace(/\/?$/, '/');
  const now = new Date().toISOString();

  const body = STATIC_PATHS.map((u) => {
    const loc = `${baseUrl}${u.path}`;
    return (
      `  <url>\n    <loc>${loc}</loc>\n    <lastmod>${now}</lastmod>\n` +
      `    <changefreq>${u.changefreq}</changefreq>\n    <priority>${u.priority}</priority>\n  </url>`
    );
  }).join('\n');

  const xml =
    '<?xml version="1.0" encoding="UTF-8"?>\n' +
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' +
    body +
    '\n</urlset>\n';

  await ensureDir(PUBLIC_DIR);
  await writeText(path.join(PUBLIC_DIR, 'sitemap.xml'), xml);
  log.info(`사이트맵 생성 완료 (${STATIC_PATHS.length} URL)`);
}

main().catch((err) => {
  log.error(err);
  process.exitCode = 1;
});
