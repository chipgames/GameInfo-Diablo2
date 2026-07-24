const BASE_PATH = '/GameInfo-Diablo2/';

const RARITY_LABEL = {
  unique: '고유',
  set: '세트',
  rare: '레어',
  magic: '매직',
  normal: '노멀'
};

const TYPE_LABEL = {
  helm: '투구',
  armor: '갑옷',
  shield: '방패',
  gloves: '장갑',
  boots: '신발',
  belt: '벨트',
  amulet: '목걸이',
  ring: '반지',
  weapon: '무기',
  axe: '도끼',
  sword: '검',
  dagger: '단검',
  mace: '둔기',
  polearm: '장병기',
  spear: '창',
  bow: '활',
  crossbow: '석궁',
  staff: '지팡이',
  wand: '마법봉',
  scepter: '셉터',
  claw: '손톱',
  orb: '오브',
  amazon: '아마존 전용',
  assassin: '암살자 전용',
  barbarian: '야만용사 전용',
  druid: '드루이드 전용',
  necromancer: '네크로맨서 전용',
  paladin: '성기사 전용',
  sorceress: '마법사 전용',
  charm: '부적',
  jewel: '쥬얼',
  other: '기타'
};

function normalize(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/\s+/g, '');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function buildSearchBlob(item) {
  return normalize(
    [
      item.name,
      item.nameEn,
      item.base,
      item.id,
      ...(item.aliases || []),
      ...(item.options || []),
      ...(item.tags || [])
    ].join(' ')
  );
}

function scoreItem(item, q) {
  const name = normalize(item.name);
  const nameEn = normalize(item.nameEn);
  const aliases = (item.aliases || []).map(normalize);
  if (name.includes(q) || nameEn.includes(q)) return 3;
  if (aliases.some((a) => a.includes(q) || q.includes(a))) return 2;
  if ((item._search || '').includes(q)) return 1;
  return 0;
}

function renderResults(items, q) {
  const list = document.getElementById('identify-results');
  const hint = document.getElementById('identify-hint');
  const empty = document.getElementById('identify-empty');
  const countEl = document.getElementById('identify-count');
  if (!list) return;

  list.innerHTML = '';
  if (!q) {
    if (hint) hint.hidden = false;
    if (empty) empty.hidden = true;
    if (countEl) countEl.textContent = '';
    return;
  }

  if (hint) hint.hidden = true;

  const ranked = items
    .map((item) => ({ item, score: scoreItem(item, q) }))
    .filter((row) => row.score > 0)
    .sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score;
      if (Boolean(b.item.popular) !== Boolean(a.item.popular)) {
        return a.item.popular ? -1 : 1;
      }
      return String(a.item.name || '').localeCompare(String(b.item.name || ''), 'ko');
    })
    .slice(0, 40);

  if (countEl) countEl.textContent = `${ranked.length}건`;
  if (empty) empty.hidden = ranked.length > 0;
  if (!ranked.length) return;

  const frag = document.createDocumentFragment();
  for (const { item } of ranked) {
    const href = `${BASE_PATH}items/#item-${encodeURIComponent(item.id)}`;
    const rarity = RARITY_LABEL[item.rarity] || item.rarity || '기타';
    const type = TYPE_LABEL[item.itemType] || item.itemType || '기타';
    const aliases =
      Array.isArray(item.aliases) && item.aliases.length
        ? `<p class="identify-aliases">별칭: ${escapeHtml(item.aliases.join(', '))}</p>`
        : '';
    const article = document.createElement('article');
    article.className = 'identify-card';
    article.setAttribute('role', 'listitem');
    article.innerHTML = `
      <div class="identify-card-head">
        <div>
          <p class="item-rarity">${escapeHtml(rarity)} · ${escapeHtml(type)}</p>
          <h3 class="item-name">
            <a href="${href}">${escapeHtml(item.name || item.nameEn || item.id)}</a>
          </h3>
          <p class="item-meta">${item.base ? `베이스: ${escapeHtml(item.base)}` : ''}</p>
          ${aliases}
        </div>
        ${item.popular ? '<span class="badge-popular">인기</span>' : ''}
      </div>
      <p class="identify-card-link"><a href="${href}">아이템 상세 보기</a></p>
    `;
    frag.appendChild(article);
  }
  list.appendChild(frag);
}

async function init() {
  const input = document.getElementById('identify-search');
  const errorEl = document.getElementById('identify-error');
  if (!input) return;

  let items = [];
  try {
    const res = await fetch(`${BASE_PATH}data/items.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error('fetch failed');
    const data = await res.json();
    items = (data.items || []).map((item) => ({
      ...item,
      _search: buildSearchBlob(item)
    }));
  } catch (_) {
    if (errorEl) errorEl.hidden = false;
    return;
  }

  let timer = 0;
  const run = () => {
    const q = normalize(input.value.trim());
    renderResults(items, q);
  };

  input.addEventListener('input', () => {
    window.clearTimeout(timer);
    timer = window.setTimeout(run, 120);
  });

  const params = new URLSearchParams(location.search);
  const qParam = params.get('q');
  if (qParam) {
    input.value = qParam;
    run();
  }
}

document.addEventListener('DOMContentLoaded', init);
