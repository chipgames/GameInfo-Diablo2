const BASE_PATH = '/GameInfo-Diablo2/';

const TIER_LABEL = { low: '하위', mid: '중위', high: '상위' };

function normalize(text) {
  return String(text || '').toLowerCase().replace(/\s+/g, '');
}

function applyFilters() {
  const q = normalize(document.getElementById('rune-search')?.value);
  const tier = document.getElementById('rune-tier')?.value || 'all';
  const cards = [...document.querySelectorAll('.rune-card')];
  let visible = 0;

  for (const card of cards) {
    const hay = card.getAttribute('data-search') || '';
    const cardTier = card.getAttribute('data-tier') || '';
    const matchQ = !q || hay.includes(q);
    const matchTier = tier === 'all' || cardTier === tier;
    const show = matchQ && matchTier;
    card.hidden = !show;
    if (show) visible++;
  }

  const count = document.getElementById('rune-count');
  if (count) count.textContent = `${visible}개 표시`;

  const empty = document.getElementById('rune-empty');
  if (empty) empty.hidden = visible > 0;
}

function bindFilters() {
  const search = document.getElementById('rune-search');
  const tier = document.getElementById('rune-tier');
  if (!search && !tier) return;

  let timer = null;
  search?.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(applyFilters, 150);
  });
  tier?.addEventListener('change', applyFilters);
  applyFilters();
}

async function ensureList() {
  const list = document.getElementById('rune-list');
  if (!list) return;
  if (list.querySelector('.rune-card')) return;

  try {
    const res = await fetch(`${BASE_PATH}data/runes.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const items = [...(data.items || [])].sort((a, b) => a.number - b.number);
    list.innerHTML = items.map(renderCard).join('');
  } catch {
    list.innerHTML = '<p class="empty-state">룬 데이터를 불러오지 못했습니다.</p>';
  }
}

function escapeHtml(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function renderCard(item) {
  const tier = item.tier || '';
  const search = normalize([
    item.name, item.nameEn, item.key,
    item.effects?.weapon, item.effects?.armorHelm, item.effects?.shield
  ].join(' '));
  const badge = item.verified
    ? ''
    : '<span class="badge badge-draft">초안</span>';

  return `
<article class="rune-card" id="rune-${escapeHtml(item.key)}" data-tier="${escapeHtml(tier)}" data-search="${escapeHtml(search)}" data-number="${item.number}">
  <header class="rune-card-head">
    <div>
      <p class="rune-number">#${item.number}</p>
      <h2 class="rune-name">${escapeHtml(item.name)}</h2>
      <p class="rune-meta">${escapeHtml(item.nameEn)} · 요구 레벨 ${item.requiredLevel ?? '-'} · ${TIER_LABEL[tier] || tier}</p>
    </div>
    ${badge}
  </header>
  <dl class="rune-effects">
    <div><dt>무기</dt><dd>${escapeHtml(item.effects?.weapon || '-')}</dd></div>
    <div><dt>방어구/투구</dt><dd>${escapeHtml(item.effects?.armorHelm || '-')}</dd></div>
    <div><dt>방패</dt><dd>${escapeHtml(item.effects?.shield || '-')}</dd></div>
  </dl>
</article>`.trim();
}

await ensureList();
bindFilters();
