function normalize(text) {
  return String(text || '').toLowerCase().replace(/\s+/g, '');
}

function applyFilters() {
  const q = normalize(document.getElementById('item-search')?.value);
  const rarity = document.getElementById('item-rarity')?.value || 'all';
  const type = document.getElementById('item-type')?.value || 'all';
  const popular = document.getElementById('item-popular')?.value || 'all';
  const cards = [...document.querySelectorAll('.item-card')];
  let visible = 0;

  for (const card of cards) {
    const isPopular = card.dataset.popular === '1';
    const matchPopular =
      popular === 'all' ||
      (popular === 'popular' && isPopular) ||
      (popular === 'other' && !isPopular);
    const matchRarity = rarity === 'all' || card.dataset.rarity === rarity;
    const matchType = type === 'all' || card.dataset.type === type;
    const matchSearch = !q || (card.dataset.search || '').includes(q);
    const show = matchPopular && matchRarity && matchType && matchSearch;
    card.hidden = !show;
    if (show) visible += 1;
  }

  const countEl = document.getElementById('item-count');
  if (countEl) countEl.textContent = `${visible} / ${cards.length}`;

  const emptyEl = document.getElementById('item-empty');
  if (emptyEl) emptyEl.hidden = visible > 0;
}

function initFromHash() {
  const hash = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (!hash) return;
  const el = document.getElementById(hash) || document.getElementById(`item-${hash}`);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  el.classList.add('is-highlight');
  setTimeout(() => el.classList.remove('is-highlight'), 1600);
}

document.addEventListener('DOMContentLoaded', () => {
  document.getElementById('item-search')?.addEventListener('input', applyFilters);
  document.getElementById('item-rarity')?.addEventListener('change', applyFilters);
  document.getElementById('item-type')?.addEventListener('change', applyFilters);
  document.getElementById('item-popular')?.addEventListener('change', applyFilters);
  applyFilters();
  initFromHash();
});
