const BASE_PATH = '/GameInfo-Diablo2/';

function el(tag, props = {}, children = []) {
  const node = document.createElement(tag);
  Object.assign(node, props);
  for (const c of [].concat(children)) {
    node.append(c instanceof Node ? c : document.createTextNode(c));
  }
  return node;
}

function formatDate(iso) {
  try {
    return new Intl.DateTimeFormat('ko-KR', { dateStyle: 'medium' }).format(new Date(iso));
  } catch {
    return '';
  }
}

async function loadNews() {
  const list = document.getElementById('news-list');
  if (!list) return;
  try {
    const res = await fetch(`${BASE_PATH}data/news.json`, { cache: 'no-cache' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    const items = (data.items ?? []).slice(0, 10);

    list.textContent = '';
    if (items.length === 0) {
      list.append(el('li', { className: 'empty-state' }, '아직 등록된 소식이 없습니다.'));
      return;
    }

    for (const item of items) {
      const link = el('a', {
        href: item.url,
        target: '_blank',
        rel: 'noopener noreferrer'
      }, item.title);
      const meta = el('span', { className: 'card-meta' },
        `${item.source?.name ?? ''} · ${formatDate(item.publishedAt)}`);
      list.append(el('li', {}, [link, meta]));
    }
  } catch (err) {
    list.textContent = '';
    list.append(el('li', { className: 'empty-state' }, '소식을 불러오지 못했습니다.'));
  }
}

function setYear() {
  const y = document.getElementById('year');
  if (y) y.textContent = String(new Date().getFullYear());
}

setYear();
loadNews();

// 푸터만 있는 페이지에서도 연도 갱신 (main.js 미로드 시 theme/nav만으로는 부족)
document.addEventListener('DOMContentLoaded', setYear);
