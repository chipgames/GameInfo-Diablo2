const CATEGORY_LABEL = {
  beginner: '초보',
  systems: '시스템',
  reference: '사이트 활용'
};

function normalize(text) {
  return String(text || '').toLowerCase().replace(/\s+/g, '');
}

function buildToc() {
  const list = document.getElementById('guide-toc-list');
  if (!list) return;
  list.innerHTML = '';
  for (const card of document.querySelectorAll('.guide-card')) {
    if (card.hidden) continue;
    const id = card.id;
    const title = card.querySelector('.guide-title')?.textContent?.trim() || id;
    const li = document.createElement('li');
    const a = document.createElement('a');
    a.href = `#${id}`;
    a.textContent = title;
    li.append(a);
    list.append(li);
  }
}

function applyFilters() {
  const q = normalize(document.getElementById('guide-search')?.value);
  const category = document.getElementById('guide-category')?.value || 'all';
  const cards = [...document.querySelectorAll('.guide-card')];
  let visible = 0;

  for (const card of cards) {
    const matchCategory = category === 'all' || card.dataset.category === category;
    const matchSearch = !q || (card.dataset.search || '').includes(q);
    const show = matchCategory && matchSearch;
    card.hidden = !show;
    if (show) visible += 1;
  }

  const countEl = document.getElementById('guide-count');
  if (countEl) {
    countEl.textContent = `${visible} / ${cards.length}`;
  }

  const emptyEl = document.getElementById('guide-empty');
  if (emptyEl) emptyEl.hidden = visible > 0;

  buildToc();
}

function bindFilters() {
  document.getElementById('guide-search')?.addEventListener('input', applyFilters);
  document.getElementById('guide-category')?.addEventListener('change', applyFilters);
  applyFilters();
}

function initFromHash() {
  const hash = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (!hash) return;
  const el = document.getElementById(hash);
  if (!el) return;
  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  el.classList.add('is-highlight');
  setTimeout(() => el.classList.remove('is-highlight'), 1600);
}

document.addEventListener('DOMContentLoaded', () => {
  bindFilters();
  initFromHash();
  window.addEventListener('hashchange', initFromHash);
});

export { CATEGORY_LABEL };
