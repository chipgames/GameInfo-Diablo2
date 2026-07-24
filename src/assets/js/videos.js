function normalize(text) {
  return String(text || '').toLowerCase().replace(/\s+/g, '');
}

function applyFilters() {
  const q = normalize(document.getElementById('video-search')?.value);
  const channelType = document.getElementById('video-channel-type')?.value || 'all';
  const cards = [...document.querySelectorAll('.video-card')];
  let visible = 0;

  for (const card of cards) {
    const matchType = channelType === 'all' || card.dataset.channelType === channelType;
    const matchSearch = !q || (card.dataset.search || '').includes(q);
    const show = matchType && matchSearch;
    card.hidden = !show;
    if (show) visible += 1;
  }

  const countEl = document.getElementById('video-count');
  if (countEl) {
    countEl.textContent = `${visible} / ${cards.length}`;
  }

  const emptyEl = document.getElementById('video-empty');
  if (emptyEl) emptyEl.hidden = visible > 0;
}

function bindFilters() {
  document.getElementById('video-search')?.addEventListener('input', applyFilters);
  document.getElementById('video-channel-type')?.addEventListener('change', applyFilters);
  applyFilters();
}

function initFromHash() {
  const hash = decodeURIComponent(location.hash.replace(/^#/, ''));
  if (!hash) return;
  const el = document.getElementById(hash) || document.getElementById(`video-${hash}`);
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
