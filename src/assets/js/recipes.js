const CATEGORY_LABEL = {
  rune: '룬',
  gem: '보석',
  socket: '소켓',
  repair: '수리·충전',
  upgrade: '승급·재굴림',
  craft: '제작',
  misc: '기타'
};

function normalize(text) {
  return String(text || '').toLowerCase().replace(/\s+/g, '');
}

function applyFilters() {
  const q = normalize(document.getElementById('recipe-search')?.value);
  const category = document.getElementById('recipe-category')?.value || 'all';
  const cards = [...document.querySelectorAll('.recipe-card')];
  let visible = 0;

  for (const card of cards) {
    const matchCategory = category === 'all' || card.dataset.category === category;
    const matchSearch = !q || (card.dataset.search || '').includes(q);
    const show = matchCategory && matchSearch;
    card.hidden = !show;
    if (show) visible += 1;
  }

  const countEl = document.getElementById('recipe-count');
  if (countEl) {
    countEl.textContent = `${visible} / ${cards.length}`;
  }

  const emptyEl = document.getElementById('recipe-empty');
  if (emptyEl) emptyEl.hidden = visible > 0;
}

function bindFilters() {
  document.getElementById('recipe-search')?.addEventListener('input', applyFilters);
  document.getElementById('recipe-category')?.addEventListener('change', applyFilters);
  applyFilters();
}

function initFromHash() {
  const hash = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (!hash) return;
  const el = document.getElementById(hash) || document.getElementById(`recipe-${hash}`);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  el.classList.add('is-highlight');
  setTimeout(() => el.classList.remove('is-highlight'), 1600);
}

document.addEventListener('DOMContentLoaded', () => {
  bindFilters();
  initFromHash();
});

export { CATEGORY_LABEL };
