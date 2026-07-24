const BASE_PATH = '/GameInfo-Diablo2/';

const CATEGORY_LABEL = {
  weapon: '무기',
  armor: '갑옷',
  helm: '투구',
  shield: '방패',
  mixed: '복합'
};

let runeNameByKey = {};

function normalize(text) {
  return String(text || '').toLowerCase().replace(/\s+/g, '');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function runeLabel(key) {
  return runeNameByKey[key] || String(key).replace(/^\w/, (c) => c.toUpperCase());
}

function runeLinks(runes) {
  return (runes || [])
    .map((r) => {
      const key = escapeHtml(r);
      const label = escapeHtml(runeLabel(r));
      return `<a class="rw-rune" href="${BASE_PATH}runes/#rune-${key}">${label}</a>`;
    })
    .join('<span class="rw-rune-sep">+</span>');
}

function effectsList(effects) {
  const list = Array.isArray(effects) ? effects : (effects ? [effects] : []);
  if (list.length === 0) return '<p class="rw-effects-empty">효과 정보 없음</p>';
  return `<ul class="rw-effects">${list.map((e) => `<li>${escapeHtml(e)}</li>`).join('')}</ul>`;
}

function renderCard(item) {
  const category = item.category || '';
  const labels = (item.runes || []).map(runeLabel);
  const search = normalize([
    item.name,
    item.nameEn,
    item.id,
    ...(item.aliases || []),
    ...(item.runes || []),
    ...labels,
    ...(item.bases || []),
    ...(Array.isArray(item.effects) ? item.effects : [item.effects])
  ].join(' '));
  const badge = item.verified ? '' : '<span class="badge badge-draft">초안</span>';
  const bases = (item.bases || []).map(escapeHtml).join(', ') || '-';

  return `
<article class="rw-card" id="rw-${escapeHtml(item.id)}" data-category="${escapeHtml(category)}" data-sockets="${item.sockets}" data-search="${escapeHtml(search)}">
  <header class="rw-card-head">
    <div>
      <p class="rw-sockets">${item.sockets}홈 · ${CATEGORY_LABEL[category] || escapeHtml(category) || '기타'}</p>
      <h2 class="rw-name">${escapeHtml(item.name)}</h2>
      <p class="rw-meta">${escapeHtml(item.nameEn)} · 요구 레벨 ${item.reqLevel ?? '-'}</p>
    </div>
    ${badge}
  </header>
  <p class="rw-runes" aria-label="룬 순서">${runeLinks(item.runes)}</p>
  <p class="rw-bases"><strong>베이스</strong> ${bases}</p>
  ${effectsList(item.effects)}
</article>`.trim();
}

function applyFilters() {
  const q = normalize(document.getElementById('rw-search')?.value);
  const category = document.getElementById('rw-category')?.value || 'all';
  const sockets = document.getElementById('rw-sockets')?.value || 'all';
  const cards = [...document.querySelectorAll('.rw-card')];
  let visible = 0;

  for (const card of cards) {
    const hay = card.getAttribute('data-search') || '';
    const cardCat = card.getAttribute('data-category') || '';
    const cardSock = card.getAttribute('data-sockets') || '';
    const matchQ = !q || hay.includes(q);
    const matchCat = category === 'all' || cardCat === category;
    const matchSock = sockets === 'all' || cardSock === sockets;
    const show = matchQ && matchCat && matchSock;
    card.hidden = !show;
    if (show) visible++;
  }

  const count = document.getElementById('rw-count');
  if (count) count.textContent = `${visible}개 표시`;

  const empty = document.getElementById('rw-empty');
  if (empty) empty.hidden = visible > 0;
}

function bindFilters() {
  const search = document.getElementById('rw-search');
  const category = document.getElementById('rw-category');
  const sockets = document.getElementById('rw-sockets');
  if (!search && !category && !sockets) return;

  let timer = null;
  search?.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(applyFilters, 150);
  });
  category?.addEventListener('change', applyFilters);
  sockets?.addEventListener('change', applyFilters);
  applyFilters();
}

async function loadRuneNames() {
  try {
    const res = await fetch(`${BASE_PATH}data/runes.json`, { cache: 'no-cache' });
    if (!res.ok) return;
    const data = await res.json();
    for (const item of data.items || []) {
      if (item.key) runeNameByKey[item.key] = item.name || item.nameEn || item.key;
    }
  } catch {
    // 정적 HTML에 이미 한글명이 있으면 무시
  }
}

function refreshRuneLabels() {
  document.querySelectorAll('.rw-card').forEach((card) => {
    const links = card.querySelectorAll('.rw-rune');
    if (!links.length) return;
    // data-search에 한글명도 보강
    const labels = [...links].map((a) => {
      const href = a.getAttribute('href') || '';
      const key = href.split('#rune-')[1];
      if (key && runeNameByKey[key]) {
        a.textContent = runeNameByKey[key];
        return runeNameByKey[key];
      }
      return a.textContent;
    });
    const prev = card.getAttribute('data-search') || '';
    card.setAttribute('data-search', normalize(`${prev} ${labels.join(' ')}`));
  });
}

async function ensureList() {
  const list = document.getElementById('rw-list');
  if (!list) return;

  await loadRuneNames();

  if (!list.querySelector('.rw-card')) {
    try {
      const res = await fetch(`${BASE_PATH}data/runewords.json`, { cache: 'no-cache' });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      const items = [...(data.items || [])].sort((a, b) => (a.reqLevel ?? 0) - (b.reqLevel ?? 0));
      list.innerHTML = items.map(renderCard).join('');
    } catch {
      list.innerHTML = '<p class="empty-state">룬워드 데이터를 불러오지 못했습니다.</p>';
    }
  } else {
    refreshRuneLabels();
  }
}

await ensureList();
bindFilters();
