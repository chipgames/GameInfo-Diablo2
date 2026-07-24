/**
 * AdSense 로더 — config/ads.json 의 enabled / publisherId 기준
 * 개별 슬롯 ID가 있으면 .ad-slot[data-ad-slot]에 디스플레이 유닛을 넣고,
 * 없으면 페이지 단위(Auto) 광고만 활성화한다.
 */
const BASE_PATH = '/GameInfo-Diablo2/';

function loadAdsScript(publisherId) {
  return new Promise((resolve, reject) => {
    if (window.adsbygoogle && window.adsbygoogle.loaded) {
      resolve();
      return;
    }
    const existing = document.querySelector('script[data-chipgames-adsense]');
    if (existing) {
      existing.addEventListener('load', () => resolve());
      existing.addEventListener('error', reject);
      return;
    }
    const s = document.createElement('script');
    s.async = true;
    s.src = `https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js?client=${encodeURIComponent(publisherId)}`;
    s.crossOrigin = 'anonymous';
    s.dataset.chipgamesAdsense = '1';
    s.onload = () => resolve();
    s.onerror = reject;
    document.head.appendChild(s);
  });
}

function pushPageLevel(publisherId) {
  try {
    (window.adsbygoogle = window.adsbygoogle || []).push({
      google_ad_client: publisherId,
      enable_page_level_ads: true
    });
  } catch (_) {
    /* ignore */
  }
}

function fillManualSlots(publisherId, slots) {
  const nodes = document.querySelectorAll('.ad-slot[data-ad-slot]');
  for (const el of nodes) {
    const key = el.getAttribute('data-ad-slot');
    const slotId = slots?.[key]?.slotId;
    if (!slotId || slotId === 'TBD') continue;

    el.removeAttribute('aria-hidden');
    el.classList.add('ad-slot-live');
    el.innerHTML = '';
    const ins = document.createElement('ins');
    ins.className = 'adsbygoogle';
    ins.style.display = 'block';
    ins.setAttribute('data-ad-client', publisherId);
    ins.setAttribute('data-ad-slot', slotId);
    ins.setAttribute('data-ad-format', 'auto');
    ins.setAttribute('data-full-width-responsive', 'true');
    el.appendChild(ins);
    try {
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch (_) {
      /* ignore */
    }
  }
}

async function initAds() {
  if (location.hostname === 'localhost' || location.hostname === '127.0.0.1') return;

  let ads;
  try {
    const res = await fetch(`${BASE_PATH}config/ads.json`, { cache: 'no-cache' });
    ads = await res.json();
  } catch (_) {
    return;
  }

  if (!ads?.enabled || !ads.publisherId) return;

  try {
    await loadAdsScript(ads.publisherId);
  } catch (_) {
    return;
  }

  if (ads.pageLevelAds !== false) {
    pushPageLevel(ads.publisherId);
  }
  fillManualSlots(ads.publisherId, ads.slots);
}

document.addEventListener('DOMContentLoaded', () => {
  initAds();
});
