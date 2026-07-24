import path from 'node:path';
import fsp from 'node:fs/promises';
import { readJson, copyDir, ensureDir } from './utils/io.js';
import { SRC_DIR, PUBLIC_DIR, configPath, dataPath } from './utils/paths.js';
import { log } from './utils/log.js';

const PROCESS_EXT = new Set(['.html', '.txt', '.webmanifest', '.xml', '.json', '.css', '.js']);
const PARTIALS_DIR = path.join(SRC_DIR, 'partials');
const TIER_LABEL = { low: '하위', mid: '중위', high: '상위' };

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function normalizeSearch(text) {
  return String(text || '').toLowerCase().replace(/\s+/g, '');
}

function renderRuneCard(item) {
  const tier = item.tier || '';
  const search = normalizeSearch([
    item.name,
    item.nameEn,
    item.key,
    item.effects?.weapon,
    item.effects?.armorHelm,
    item.effects?.shield
  ].join(' '));
  const badge = item.verified
    ? ''
    : '<span class="badge badge-draft">초안</span>';

  return [
    `<article class="rune-card" id="rune-${escapeHtml(item.key)}" data-tier="${escapeHtml(tier)}" data-search="${escapeHtml(search)}" data-number="${item.number}">`,
    '  <header class="rune-card-head">',
    '    <div>',
    `      <p class="rune-number">#${item.number}</p>`,
    `      <h2 class="rune-name">${escapeHtml(item.name)}</h2>`,
    `      <p class="rune-meta">${escapeHtml(item.nameEn)} · 요구 레벨 ${item.requiredLevel ?? '-'} · ${TIER_LABEL[tier] || escapeHtml(tier)}</p>`,
    '    </div>',
    `    ${badge}`,
    '  </header>',
    '  <dl class="rune-effects">',
    `    <div><dt>무기</dt><dd>${escapeHtml(item.effects?.weapon || '-')}</dd></div>`,
    `    <div><dt>방어구/투구</dt><dd>${escapeHtml(item.effects?.armorHelm || '-')}</dd></div>`,
    `    <div><dt>방패</dt><dd>${escapeHtml(item.effects?.shield || '-')}</dd></div>`,
    '  </dl>',
    '</article>'
  ].join('\n');
}

async function buildRunesStatic() {
  try {
    const data = await readJson(dataPath('runes.json'));
    const items = [...(data.items || [])].sort((a, b) => a.number - b.number);
    if (items.length === 0) {
      return '<p class="empty-state">등록된 룬이 없습니다.</p>';
    }
    return items.map(renderRuneCard).join('\n');
  } catch (err) {
    log.warn(`룬 정적 HTML 생성 실패: ${err.message}`);
    return '<p class="empty-state">룬 데이터를 불러오지 못했습니다.</p>';
  }
}

const RW_CATEGORY_LABEL = {
  weapon: '무기',
  armor: '갑옷',
  helm: '투구',
  shield: '방패',
  mixed: '복합'
};

function renderRunewordCard(item, basePath, runeNameByKey = {}) {
  const category = item.category || '';
  const runeLabels = (item.runes || []).map((r) => runeNameByKey[r] || r);
  const search = normalizeSearch([
    item.name,
    item.nameEn,
    item.id,
    ...(item.aliases || []),
    ...(item.runes || []),
    ...runeLabels,
    ...(item.bases || []),
    ...(Array.isArray(item.effects) ? item.effects : [item.effects])
  ].join(' '));
  const badge = item.verified
    ? ''
    : '<span class="badge badge-draft">초안</span>';
  const bases = (item.bases || []).map(escapeHtml).join(', ') || '-';
  const runeHtml = (item.runes || [])
    .map((r) => {
      const key = escapeHtml(r);
      const label = escapeHtml(runeNameByKey[r] || String(r).replace(/^\w/, (c) => c.toUpperCase()));
      return `<a class="rw-rune" href="${basePath}runes/#rune-${key}">${label}</a>`;
    })
    .join('<span class="rw-rune-sep">+</span>');
  const effects = Array.isArray(item.effects) ? item.effects : (item.effects ? [item.effects] : []);
  const effectsHtml = effects.length
    ? `<ul class="rw-effects">${effects.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>`
    : '<p class="rw-effects-empty">효과 정보 없음</p>';

  return [
    `<article class="rw-card" id="rw-${escapeHtml(item.id)}" data-category="${escapeHtml(category)}" data-sockets="${item.sockets}" data-search="${escapeHtml(search)}">`,
    '  <header class="rw-card-head">',
    '    <div>',
    `      <p class="rw-sockets">${item.sockets}홈 · ${RW_CATEGORY_LABEL[category] || escapeHtml(category) || '기타'}</p>`,
    `      <h2 class="rw-name">${escapeHtml(item.name)}</h2>`,
    `      <p class="rw-meta">${escapeHtml(item.nameEn)} · 요구 레벨 ${item.reqLevel ?? '-'}</p>`,
    '    </div>',
    `    ${badge}`,
    '  </header>',
    `  <p class="rw-runes" aria-label="룬 순서">${runeHtml}</p>`,
    `  <p class="rw-bases"><strong>베이스</strong> ${bases}</p>`,
    `  ${effectsHtml}`,
    '</article>'
  ].join('\n');
}

async function loadRuneNameMap() {
  const data = await readJson(dataPath('runes.json'));
  const map = {};
  for (const item of data.items || []) {
    if (item.key) map[item.key] = item.name || item.nameEn || item.key;
  }
  return map;
}

async function buildRunewordsStatic(basePath) {
  try {
    const runeNameByKey = await loadRuneNameMap();
    const data = await readJson(dataPath('runewords.json'));
    const items = [...(data.items || [])].sort((a, b) => (a.reqLevel ?? 0) - (b.reqLevel ?? 0));
    if (items.length === 0) {
      return '<p class="empty-state">등록된 룬워드가 없습니다.</p>';
    }
    return items.map((item) => renderRunewordCard(item, basePath, runeNameByKey)).join('\n');
  } catch (err) {
    log.warn(`룬워드 정적 HTML 생성 실패: ${err.message}`);
    return '<p class="empty-state">룬워드 데이터를 불러오지 못했습니다.</p>';
  }
}

const RECIPE_CATEGORY_LABEL = {
  rune: '룬',
  gem: '보석',
  socket: '소켓',
  repair: '수리·충전',
  upgrade: '승급·재굴림',
  craft: '제작',
  misc: '기타'
};

const RECIPE_CATEGORY_ORDER = ['rune', 'gem', 'socket', 'repair', 'upgrade', 'craft', 'misc'];

function renderRecipeCard(item) {
  const category = item.category || '';
  const ingredients = Array.isArray(item.ingredients) ? item.ingredients : [];
  const search = normalizeSearch([
    item.name,
    item.nameEn,
    item.id,
    item.result,
    item.notes,
    ...ingredients
  ].join(' '));
  const badge = item.verified
    ? ''
    : '<span class="badge badge-draft">초안</span>';
  const ingredientsHtml = ingredients.length
    ? `<ul class="recipe-ingredients">${ingredients.map((ing) => `<li>${escapeHtml(ing)}</li>`).join('')}</ul>`
    : '<p class="recipe-empty-line">재료 정보 없음</p>';
  const notesHtml = item.notes
    ? `<p class="recipe-notes">${escapeHtml(item.notes)}</p>`
    : '';

  return [
    `<article class="recipe-card" id="recipe-${escapeHtml(item.id)}" data-category="${escapeHtml(category)}" data-search="${escapeHtml(search)}">`,
    '  <header class="recipe-card-head">',
    '    <div>',
    `      <p class="recipe-category">${RECIPE_CATEGORY_LABEL[category] || escapeHtml(category) || '기타'}</p>`,
    `      <h2 class="recipe-name">${escapeHtml(item.name)}</h2>`,
    `      <p class="recipe-meta">${escapeHtml(item.nameEn || '')}</p>`,
    '    </div>',
    `    ${badge}`,
    '  </header>',
    '  <div class="recipe-body">',
    '    <div class="recipe-block">',
    '      <h3 class="recipe-block-title">재료</h3>',
    `      ${ingredientsHtml}`,
    '    </div>',
    '    <div class="recipe-block">',
    '      <h3 class="recipe-block-title">결과</h3>',
    `      <p class="recipe-result">${escapeHtml(item.result || '-')}</p>`,
    '    </div>',
    '  </div>',
    `  ${notesHtml}`,
    '</article>'
  ].join('\n');
}

async function buildRecipesStatic() {
  try {
    const data = await readJson(dataPath('recipes.json'));
    const items = [...(data.items || [])]
      .map((item, index) => ({ item, index }))
      .sort((a, b) => {
        const ai = RECIPE_CATEGORY_ORDER.indexOf(a.item.category);
        const bi = RECIPE_CATEGORY_ORDER.indexOf(b.item.category);
        const ao = ai === -1 ? 99 : ai;
        const bo = bi === -1 ? 99 : bi;
        if (ao !== bo) return ao - bo;
        return a.index - b.index;
      })
      .map(({ item }) => item);
    if (items.length === 0) {
      return '<p class="empty-state">등록된 조합법이 없습니다.</p>';
    }
    return items.map(renderRecipeCard).join('\n');
  } catch (err) {
    log.warn(`조합법 정적 HTML 생성 실패: ${err.message}`);
    return '<p class="empty-state">조합법 데이터를 불러오지 못했습니다.</p>';
  }
}

const ITEM_TYPE_LABEL = {
  helm: '투구',
  armor: '갑옷',
  gloves: '장갑',
  boots: '신발',
  belt: '허리띠',
  shield: '방패',
  amulet: '목걸이',
  ring: '반지',
  weapon: '무기',
  charm: '참',
  misc: '기타'
};

const ITEM_RARITY_LABEL = {
  unique: '고유',
  set: '세트'
};

const ITEM_TYPE_ORDER = [
  'helm', 'armor', 'gloves', 'boots', 'belt', 'shield', 'amulet', 'ring', 'weapon', 'charm', 'misc'
];

function formatRequirements(req) {
  if (!req || typeof req !== 'object') return '';
  const parts = [];
  if (req.level != null) parts.push(`요구 레벨 ${req.level}`);
  if (req.str != null) parts.push(`힘 ${req.str}`);
  if (req.dex != null) parts.push(`민첩 ${req.dex}`);
  return parts.join(' · ');
}

function renderItemCard(item) {
  const type = item.itemType || '';
  const rarity = item.rarity || '';
  const popular = Boolean(item.popular);
  const options = Array.isArray(item.options) ? item.options : [];
  const aliases = Array.isArray(item.aliases) ? item.aliases : [];
  const tags = Array.isArray(item.tags) ? item.tags : [];
  const search = normalizeSearch([
    item.name,
    item.nameEn,
    item.id,
    item.base,
    item.setName,
    item.notes,
    popular ? '인기 popular' : '',
    ...aliases,
    ...options,
    ...tags
  ].join(' '));
  const badges = [];
  if (popular) badges.push('<span class="badge badge-popular">인기</span>');
  const req = formatRequirements(item.requirements);
  const optionsHtml = options.length
    ? `<ul class="item-options">${options.map((o) => `<li>${escapeHtml(o)}</li>`).join('')}</ul>`
    : '<p class="item-empty-line">옵션 정보 없음</p>';
  const tagsHtml = tags.length
    ? `<p class="item-tags">${tags.map((t) => `<span class="item-tag">${escapeHtml(t)}</span>`).join('')}</p>`
    : '';
  const notesHtml = item.notes
    ? `<p class="item-notes">${escapeHtml(item.notes)}</p>`
    : '';
  const setLine = item.setName
    ? `<p class="item-set"><strong>세트</strong> ${escapeHtml(item.setName)}</p>`
    : '';

  return [
    `<article class="item-card" id="item-${escapeHtml(item.id)}" data-type="${escapeHtml(type)}" data-rarity="${escapeHtml(rarity)}" data-popular="${popular ? '1' : '0'}" data-search="${escapeHtml(search)}">`,
    '  <header class="item-card-head">',
    '    <div>',
    `      <p class="item-rarity">${ITEM_RARITY_LABEL[rarity] || escapeHtml(rarity) || '기타'} · ${ITEM_TYPE_LABEL[type] || escapeHtml(type) || '기타'}</p>`,
    `      <h2 class="item-name">${escapeHtml(item.name)}</h2>`,
    `      <p class="item-meta">${escapeHtml(item.nameEn || '')}${req ? ` · ${escapeHtml(req)}` : ''}</p>`,
    `      <p class="item-base"><strong>베이스</strong> ${escapeHtml(item.base || '-')}</p>`,
    `      ${setLine}`,
    '    </div>',
    `    <div class="item-badges">${badges.join('')}</div>`,
    '  </header>',
    `  ${optionsHtml}`,
    `  ${tagsHtml}`,
    `  ${notesHtml}`,
    '</article>'
  ].join('\n');
}

async function buildItemsStatic() {
  try {
    const data = await readJson(dataPath('items.json'));
    const items = [...(data.items || [])]
      .map((item, index) => ({ item, index }))
      .sort((a, b) => {
        if (Boolean(a.item.popular) !== Boolean(b.item.popular)) {
          return a.item.popular ? -1 : 1;
        }
        const ai = ITEM_TYPE_ORDER.indexOf(a.item.itemType);
        const bi = ITEM_TYPE_ORDER.indexOf(b.item.itemType);
        const ao = ai === -1 ? 99 : ai;
        const bo = bi === -1 ? 99 : bi;
        if (ao !== bo) return ao - bo;
        return a.index - b.index;
      })
      .map(({ item }) => item);
    if (items.length === 0) {
      return '<p class="empty-state">등록된 아이템이 없습니다.</p>';
    }
    return items.map(renderItemCard).join('\n');
  } catch (err) {
    log.warn(`아이템 정적 HTML 생성 실패: ${err.message}`);
    return '<p class="empty-state">아이템 데이터를 불러오지 못했습니다.</p>';
  }
}

const GUIDE_CATEGORY_LABEL = {
  beginner: '초보',
  systems: '시스템',
  reference: '사이트 활용'
};

function renderGuideSection(section) {
  const parts = [];
  if (section.heading) {
    parts.push(`    <h3>${escapeHtml(section.heading)}</h3>`);
  }
  for (const p of section.paragraphs || []) {
    parts.push(`    <p>${escapeHtml(p)}</p>`);
  }
  if (section.bullets?.length) {
    parts.push('    <ul>');
    for (const b of section.bullets) {
      parts.push(`      <li>${escapeHtml(b)}</li>`);
    }
    parts.push('    </ul>');
  }
  return parts.join('\n');
}

function renderGuideCard(item, basePath) {
  const category = item.category || '';
  const search = normalizeSearch(
    [item.title, item.summary, ...(item.tags || []), category, GUIDE_CATEGORY_LABEL[category] || '']
      .concat((item.sections || []).flatMap((s) => [
        s.heading,
        ...(s.paragraphs || []),
        ...(s.bullets || [])
      ]))
      .join(' ')
  );
  const badge = item.verified
    ? ''
    : '<span class="badge badge-draft">초안</span>';
  const catLabel = GUIDE_CATEGORY_LABEL[category] || category || '가이드';
  const reviewed = item.reviewedAt
    ? `검수 ${String(item.reviewedAt).slice(0, 10)}${item.reviewedVersion ? ` · v${escapeHtml(item.reviewedVersion)}` : ''}`
    : '';

  const sectionsHtml = (item.sections || []).map(renderGuideSection).join('\n');

  let relatedHtml = '';
  if (item.related?.length) {
    const links = item.related
      .map((r) => {
        const href = `${basePath}${String(r.path || '').replace(/^\//, '')}`;
        return `<a href="${escapeHtml(href)}">${escapeHtml(r.label)}</a>`;
      })
      .join('');
    relatedHtml = `  <p class="guide-related"><span>관련</span> ${links}</p>`;
  }

  const tagsHtml = (item.tags || []).length
    ? `  <p class="item-tags">${(item.tags || []).map((t) => `<span class="item-tag">${escapeHtml(t)}</span>`).join('')}</p>`
    : '';

  return [
    `<article class="guide-card" id="${escapeHtml(item.slug)}" data-category="${escapeHtml(category)}" data-search="${escapeHtml(search)}">`,
    '  <header class="guide-card-head">',
    '    <div>',
    `      <p class="guide-kicker">${escapeHtml(catLabel)}</p>`,
    `      <h2 class="guide-title">${escapeHtml(item.title)}</h2>`,
    `      <p class="guide-summary">${escapeHtml(item.summary)}</p>`,
    reviewed ? `      <p class="guide-meta">${reviewed}</p>` : '',
    '    </div>',
    `    ${badge}`,
    '  </header>',
    '  <div class="guide-body prose">',
    sectionsHtml,
    '  </div>',
    relatedHtml,
    tagsHtml,
    '</article>'
  ]
    .filter(Boolean)
    .join('\n');
}

async function buildGuidesStatic(basePath) {
  try {
    const data = await readJson(dataPath('guides.json'));
    const items = (data.items || []).filter((g) => g.verified !== false);
    if (items.length === 0) {
      return '<p class="empty-state">등록된 가이드가 없습니다.</p>';
    }
    return items.map((item) => renderGuideCard(item, basePath)).join('\n');
  } catch (err) {
    log.warn(`가이드 정적 HTML 생성 실패: ${err.message}`);
    return '<p class="empty-state">가이드 데이터를 불러오지 못했습니다.</p>';
  }
}

function youtubeIdFromItem(item) {
  if (item.youtubeId) return String(item.youtubeId);
  const m = String(item.url || '').match(/[?&]v=([a-zA-Z0-9_-]{6,})/);
  return m ? m[1] : '';
}

function renderVideoCard(item, basePath) {
  const channelType = item.channelType || 'creator';
  const typeLabel = channelType === 'official' ? '공식' : '크리에이터';
  const displayTitle = item.titleKo || item.title;
  const ytId = youtubeIdFromItem(item);
  const search = normalizeSearch(
    [displayTitle, item.title, item.channelName, typeLabel, item.note, ...(item.tags || [])].join(' ')
  );
  const badge = item.verified
    ? ''
    : '<span class="badge badge-draft">초안</span>';
  const typeBadge =
    channelType === 'official'
      ? '<span class="badge badge-official">공식</span>'
      : '<span class="badge badge-creator">크리에이터</span>';

  let mediaHtml = '';
  if (item.displayMode === 'embed' && channelType === 'official' && ytId) {
    mediaHtml = [
      '  <div class="video-embed">',
      `    <iframe`,
      `      src="https://www.youtube-nocookie.com/embed/${escapeHtml(ytId)}"`,
      `      title="${escapeHtml(displayTitle)}"`,
      '      loading="lazy"',
      '      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"',
      '      allowfullscreen',
      '      referrerpolicy="strict-origin-when-cross-origin"',
      '    ></iframe>',
      '  </div>'
    ].join('\n');
  } else {
    const thumb =
      item.youtubeThumbnailUrl ||
      (ytId ? `https://i.ytimg.com/vi/${ytId}/hqdefault.jpg` : `${basePath}images/default-thumbnail.png`);
    mediaHtml = [
      '  <a class="video-link-card" href="' + escapeHtml(item.url) + '" target="_blank" rel="noopener noreferrer">',
      `    <img src="${escapeHtml(thumb)}" alt="" width="480" height="270" loading="lazy" />`,
      '    <span class="video-link-label">YouTube에서 보기</span>',
      '  </a>'
    ].join('\n');
  }

  const noteHtml = item.note
    ? `  <p class="video-note">${escapeHtml(item.note)}</p>`
    : '';
  const tagsHtml = (item.tags || []).length
    ? `  <p class="item-tags">${(item.tags || []).map((t) => `<span class="item-tag">${escapeHtml(t)}</span>`).join('')}</p>`
    : '';
  const external = `  <p class="video-external"><a href="${escapeHtml(item.url)}" target="_blank" rel="noopener noreferrer">원문 링크 · ${escapeHtml(item.channelName)}</a></p>`;

  return [
    `<article class="video-card" id="${escapeHtml(item.id)}" data-channel-type="${escapeHtml(channelType)}" data-search="${escapeHtml(search)}">`,
    '  <header class="video-card-head">',
    '    <div>',
    `      <h2 class="video-title">${escapeHtml(displayTitle)}</h2>`,
    item.titleKo && item.title && item.titleKo !== item.title
      ? `      <p class="video-title-en">${escapeHtml(item.title)}</p>`
      : '',
    `      <p class="video-meta">${escapeHtml(item.channelName)} · ${typeLabel}</p>`,
    '    </div>',
    '    <div class="item-badges">',
    `      ${typeBadge}`,
    `      ${badge}`,
    '    </div>',
    '  </header>',
    mediaHtml,
    noteHtml,
    tagsHtml,
    external,
    '</article>'
  ]
    .filter(Boolean)
    .join('\n');
}

async function buildVideosStatic(basePath) {
  try {
    const data = await readJson(dataPath('videos.json'));
    const items = (data.items || []).filter(
      (v) => v.verified !== false && v.active !== false
    );
    if (items.length === 0) {
      return '<p class="empty-state">등록된 영상이 없습니다.</p>';
    }
    return items.map((item) => renderVideoCard(item, basePath)).join('\n');
  } catch (err) {
    log.warn(`영상 정적 HTML 생성 실패: ${err.message}`);
    return '<p class="empty-state">영상 데이터를 불러오지 못했습니다.</p>';
  }
}

function buildTokens(site, ads, game) {
  const base = site.basePath ?? '/';
  return {
    '{{BASE_PATH}}': base,
    '{{SITE_URL}}': site.url ?? '',
    '{{ORIGIN}}': site.origin ?? '',
    '{{SITE_NAME}}': site.siteName ?? '',
    '{{SHORT_NAME}}': site.shortName ?? '',
    '{{SITE_DESCRIPTION}}': site.description ?? '',
    '{{TAGLINE}}': site.tagline === 'TBD' ? '' : (site.tagline ?? ''),
    '{{LOCALE}}': site.locale ?? 'ko-KR',
    '{{CONTACT_EMAIL}}': site.contactEmail ?? '',
    '{{OG_IMAGE}}': (site.url ?? '') + (site.og?.defaultImage ?? ''),
    '{{THEME_COLOR_LIGHT}}': site.theme?.light?.themeColor ?? '#ffffff',
    '{{THEME_COLOR_DARK}}': site.theme?.dark?.themeColor ?? '#000000',
    '{{CONTENT_MAX_WIDTH}}': String(site.layout?.contentMaxWidthPx ?? 1280),
    '{{GAME_NAME}}': game.name ?? '',
    '{{GAME_NAME_EN}}': game.nameEn ?? '',
    '{{ADSENSE_PUBLISHER_ID}}': ads.publisherId ?? '',
    '{{ADSENSE_ENABLED}}': String(Boolean(ads.enabled)),
    '{{GOOGLE_VERIFICATION_META}}': verificationMeta(
      'google-site-verification',
      site.verification?.googleVerification
    ),
    '{{NAVER_VERIFICATION_META}}': verificationMeta(
      'naver-site-verification',
      site.verification?.naverVerification
    )
  };
}

/** TBD/빈 값이면 빈 문자열 — 빈 content 메타 태그를 출력하지 않음 */
function verificationMeta(name, value) {
  const code = String(value ?? '').trim();
  if (!code || code === 'TBD') return '';
  const safe = code.replace(/"/g, '');
  return `<meta name="${name}" content="${safe}" />\n`;
}

function applyTokens(text, tokens) {
  let out = text;
  for (const [key, value] of Object.entries(tokens)) {
    out = out.split(key).join(value);
  }
  return out;
}

async function loadPartials() {
  const names = ['head', 'header', 'footer'];
  const map = {};
  for (const name of names) {
    map[name] = await fsp.readFile(path.join(PARTIALS_DIR, `${name}.html`), 'utf8');
  }
  return map;
}

function applyIncludes(text, partials) {
  return text
    .replaceAll('{{INCLUDE:head}}', partials.head)
    .replaceAll('{{INCLUDE:header}}', partials.header)
    .replaceAll('{{INCLUDE:footer}}', partials.footer);
}

function extractPageMeta(html, siteUrl, fileRel) {
  const titleMatch = html.match(/<title>([\s\S]*?)<\/title>/i);
  const descMatch = html.match(/<meta\s+name=["']description["']\s+content=["']([\s\S]*?)["']/i);
  const title = titleMatch ? titleMatch[1].trim() : '';
  const description = descMatch ? descMatch[1].trim() : '';

  let rel = fileRel.replace(/\\/g, '/');
  if (rel.endsWith('/index.html')) rel = rel.slice(0, -'index.html'.length);
  else if (rel === 'index.html') rel = '';
  else if (rel.endsWith('.html')) rel = rel.slice(0, -5);

  const base = (siteUrl ?? '').replace(/\/?$/, '/');
  const canonical = base + rel.replace(/^\//, '');
  return { title, description, canonical };
}

async function walk(dir) {
  const out = [];
  const entries = await fsp.readdir(dir, { withFileTypes: true });
  for (const entry of entries) {
    const full = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      if (entry.name === 'partials') continue;
      out.push(...(await walk(full)));
    } else {
      out.push(full);
    }
  }
  return out;
}

async function removePublicPartials() {
  await fsp.rm(path.join(PUBLIC_DIR, 'partials'), { recursive: true, force: true });
}

async function main() {
  await ensureDir(PUBLIC_DIR);
  await copyDir(SRC_DIR, PUBLIC_DIR);
  await removePublicPartials();

  const site = await readJson(configPath('site.json'));
  const ads = await readJson(configPath('ads.json'));
  const game = await readJson(configPath('game.json'));
  const tokens = buildTokens(site, ads, game);
  const partials = await loadPartials();
  const runesStatic = await buildRunesStatic();
  const runewordsStatic = await buildRunewordsStatic(tokens['{{BASE_PATH}}']);
  const recipesStatic = await buildRecipesStatic();
  const itemsStatic = await buildItemsStatic();
  const guidesStatic = await buildGuidesStatic(tokens['{{BASE_PATH}}']);
  const videosStatic = await buildVideosStatic(tokens['{{BASE_PATH}}']);

  const files = await walk(PUBLIC_DIR);
  let processed = 0;
  for (const file of files) {
    if (!PROCESS_EXT.has(path.extname(file))) continue;
    if (file.includes(`${path.sep}data${path.sep}`)) continue;
    const raw = await fsp.readFile(file, 'utf8');
    if (!raw.includes('{{')) continue;

    const rel = path.relative(PUBLIC_DIR, file);
    const pageMeta = extractPageMeta(raw, site.url, rel);

    const pageTokens = {
      ...tokens,
      '{{PAGE_TITLE}}': applyTokens(pageMeta.title || tokens['{{SITE_NAME}}'], tokens),
      '{{PAGE_DESCRIPTION}}': applyTokens(
        pageMeta.description || tokens['{{SITE_DESCRIPTION}}'],
        tokens
      ),
      '{{PAGE_CANONICAL}}': pageMeta.canonical || tokens['{{SITE_URL}}'],
      '{{RUNES_STATIC}}': runesStatic,
      '{{RUNEWORDS_STATIC}}': runewordsStatic,
      '{{RECIPES_STATIC}}': recipesStatic,
      '{{ITEMS_STATIC}}': itemsStatic,
      '{{GUIDES_STATIC}}': guidesStatic,
      '{{VIDEOS_STATIC}}': videosStatic
    };

    let out = applyIncludes(raw, partials);
    out = applyTokens(out, pageTokens);
    await fsp.writeFile(file, out, 'utf8');
    processed++;
  }

  log.info(`정적 페이지 생성 완료 (토큰·파셜 치환 ${processed}개 파일)`);
}

main().catch((err) => {
  log.error(err);
  process.exitCode = 1;
});
