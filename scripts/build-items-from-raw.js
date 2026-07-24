/**
 * data/raw (blizzhackers/d2data) → data/items.json
 * - 고유·세트 전량 생성
 * - 기존 수동 검수 항목(options·한국어명)은 nameEn 기준으로 병합
 * - popular: true → 인기 배지·필터
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { applyNamesToItems, loadLocaleNames } from './apply-item-names-ko.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.join(__dirname, '..');
const RAW = path.join(ROOT, 'data', 'raw');
const OUT = path.join(ROOT, 'data', 'items.json');
const CURATED = path.join(ROOT, 'data', 'items.json');

function load(name) {
  return JSON.parse(fs.readFileSync(path.join(RAW, name), 'utf8'));
}

function slugify(text) {
  return String(text || '')
    .toLowerCase()
    .replace(/['']/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

/** 거래·검색에 자주 쓰는 인기 아이템 (영문 index/nameEn) */
const POPULAR_NAMES = new Set([
  'Harlequin Crest',
  "Andariel's Visage",
  "Griffon's Eye",
  "Nightwing's Veil",
  'Vampire Gaze',
  'Crown of Ages',
  'Skin of the Vipermagi',
  "Ormus' Robes",
  'Arachnid Mesh',
  "Verdungo's Hearty Cord",
  "Thundergod's Vigor",
  'String of Ears',
  "Nosferatu's Coil",
  'Goldwrap',
  'Razortail',
  'Magefist',
  'Frostburn',
  "Dracul's Grasp",
  'Chance Guards',
  'Laying of Hands',
  'Bloodfist',
  'Steelrend',
  'War Traveler',
  'Gore Rider',
  'Sandstorm Trek',
  'Waterwalk',
  'Silkweave',
  'Shadow Dancer',
  'Stormshield',
  'Herald of Zakarum',
  'Homunculus',
  'Lidless Wall',
  "Moser's Blessed Circle",
  "Mara's Kaleidoscope",
  "Highlord's Wrath",
  'Metalgrid',
  "Tal Rasha's Adjudication",
  'Stone of Jordan',
  "Bul-Kathos' Wedding Band",
  'Raven Frost',
  'Nagelring',
  'Dwarf Star',
  'Wisp Projector',
  "Nature's Peace",
  'The Oculus',
  "Eschuta's Temper",
  "Death's Fathom",
  "Titan's Revenge",
  'Thunderstroke',
  'Windforce',
  'Buriza-Do Kyanon',
  'Wizardspike',
  'Death Cleaver',
  "The Reaper's Toll",
  "Death's Web",
  'Boneshade',
  'Ribcracker',
  'Lightsabre',
  'Azurewrath',
  "Shaftstop",
  "Skullder's Ire",
  "Tyrael's Might",
  "Guardian Angel",
  "Duriel's Shell",
  "Arreat's Face",
  "Jalal's Mane",
  "Guillaume's Face",
  "Tal Rasha's Guardianship",
  "Tal Rasha's Lidless Eye",
  "Tal Rasha's Horadric Crest",
  "Tal Rasha's Fine-Spun Cloth",
  "Immortal King's Soul Cage",
  "Immortal King's Stone Crusher",
  "Immortal King's Detail",
  "Immortal King's Forge",
  "Immortal King's Pillar",
  "Immortal King's Will",
  "Trang-Oul's Avatar",
  "Trang-Oul's Guise",
  "Trang-Oul's Scales",
  "Trang-Oul's Claws",
  "Trang-Oul's Girth",
  "Trang-Oul's Wing",
  "Natalya's Totem",
  "Natalya's Shadow",
  "Natalya's Mark",
  "Natalya's Soul",
  "Natalya's Soul",
  "Griswold's Legacy",
  "Griswold's Valor",
  "Griswold's Heart",
  "Griswold's Redemption",
  "Griswold's Honor",
  'Annihilus',
  'Hellfire Torch',
  "Gheed's Fortune"
]);

/** prop code → 한글 라벨 (영문 툴팁과 함께 표기) */
const PROP_KO = {
  'allskills': '모든 기술',
  'all-stats': '모든 능력치',
  'str': '힘',
  'dex': '민첩',
  'vit': '활력',
  'enr': '에너지',
  'hp': '생명력',
  'mana': '마나',
  'hp%': '최대 생명력 %',
  'mana%': '최대 마나 %',
  'hp/lvl': '생명력 (레벨 비례)',
  'mana/lvl': '마나 (레벨 비례)',
  'ac': '방어력',
  'ac%': '방어력 % 증가',
  'ac/lvl': '방어력 (레벨 비례)',
  'ac-miss': '원거리 방어력',
  'ac-hth': '근접 방어력',
  'cast1': '시전 속도',
  'cast2': '시전 속도',
  'cast3': '시전 속도',
  'swing1': '공격 속도',
  'swing2': '공격 속도',
  'swing3': '공격 속도',
  'balance1': '타격 회복 속도',
  'balance2': '타격 회복 속도',
  'balance3': '타격 회복 속도',
  'move1': '달리기/걷기 속도',
  'move2': '달리기/걷기 속도',
  'move3': '달리기/걷기 속도',
  'block': '블록 확률',
  'block2': '블록 속도',
  'block3': '블록 속도',
  'res-all': '모든 저항',
  'res-fire': '화염 저항',
  'res-cold': '냉기 저항',
  'res-ltng': '번개 저항',
  'res-pois': '독 저항',
  'res-mag': '마법 저항',
  'res-fire-max': '최대 화염 저항',
  'res-cold-max': '최대 냉기 저항',
  'res-ltng-max': '최대 번개 저항',
  'res-pois-max': '최대 독 저항',
  'res-pois-len': '독 지속시간 감소',
  'red-dmg': '피해 감소',
  'red-dmg%': '피해 % 감소',
  'red-mag': '마법 피해 감소',
  'abs-fire': '화염 흡수 %',
  'abs-fire%': '화염 흡수',
  'abs-cold': '냉기 흡수 %',
  'abs-cold%': '냉기 흡수',
  'abs-ltng': '번개 흡수 %',
  'abs-ltng%': '번개 흡수',
  'lifesteal': '생명력 훔치기',
  'manasteal': '마나 훔치기',
  'mag%': '마법 아이템 발견',
  'gold%': '금화 획득량',
  'crush': '강타',
  'deadly': '치명적 공격',
  'deadly/lvl': '치명적 공격 (레벨 비례)',
  'openwounds': '상처 벌리기',
  'knock': '넉백',
  'ignore-ac': '대상 방어 무시',
  'reduce-ac': '대상 방어력 감소',
  'indestruct': '파괴 불가',
  'ethereal': '에테리얼',
  'nofreeze': '동결되지 않음',
  'half-freeze': '동결 지속시간 절반',
  'freeze': '대상 동결',
  'slow': '대상 감속',
  'sock': '소켓',
  'ease': '착용 조건',
  'regen': '생명력 재생',
  'regen-mana': '마나 재생',
  'regen-stam': '지구력 회복',
  'stam': '최대 지구력',
  'stamdrain': '지구력 소모 감소',
  'heal-kill': '처치 시 생명력',
  'mana-kill': '처치 시 마나',
  'light': '광원 반경',
  'thorns': '공격자 피해',
  'light-thorns': '공격자 번개 피해',
  'thorns/lvl': '공격자 피해 (레벨 비례)',
  'dmg%': '피해 % 증가',
  'dmg': '피해',
  'dmg-min': '최소 피해',
  'dmg-max': '최대 피해',
  'dmg/lvl': '최대 피해 (레벨 비례)',
  'dmg%/lvl': '피해 % (레벨 비례)',
  'dmg-fire': '화염 피해',
  'dmg-cold': '냉기 피해',
  'dmg-ltng': '번개 피해',
  'dmg-pois': '독 피해',
  'dmg-mag': '마법 피해',
  'dmg-norm': '물리 피해',
  'dmg-to-mana': '피해→마나',
  'extra-fire': '화염 기술 피해',
  'extra-cold': '냉기 기술 피해',
  'extra-ltng': '번개 기술 피해',
  'extra-pois': '독 기술 피해',
  'extra-mag': '마법 기술 피해',
  'pierce-fire': '적의 화염 저항',
  'pierce-cold': '적의 냉기 저항',
  'pierce-ltng': '적의 번개 저항',
  'pierce-pois': '적의 독 저항',
  'fireskill': '화염 기술',
  'sor': '원소술사 기술',
  'nec': '강령술사 기술',
  'pal': '성기사 기술',
  'ama': '아마존 기술',
  'bar': '야만용사 기술',
  'dru': '드루이드 기술',
  'ass': '암살자 기술',
  'att': '명중률',
  'att%': '명중률 보너스',
  'att/lvl': '명중률 (레벨 비례)',
  'noheal': '괴물 회복 저지',
  'howl': '적 도주',
  'stupidity': '대상 실명',
  'rip': '처치 시 안식',
  'cheap': '상점 가격 감소',
  'addxp': '경험치 획득',
  'rep-dur': '내구도 재생',
  'rep-quant': '수량 재생',
  'stack': '최대 수량 증가',
  'charged': '충전 스킬',
  'hit-skill': '타격 시 시전',
  'gethit-skill': '피격 시 시전',
  'att-skill': '공격 시 시전',
  'kill-skill': '처치 시 시전',
  'death-skill': '사망 시 시전',
  'levelup-skill': '레벨업 시 시전',
  'aura': '장착 시 오라',
  'skill': '기술',
  'skilltab': '기술 탭',
  'oskill': '공용 기술',
  'pierce': '관통',
  'explosivearrow': '폭발 화살',
  'magicarrow': '마법 화살',
  'reanimate': '소생',
  'dmg-demon': '악마 피해',
  'dmg-undead': '언데드 피해',
  'att-demon': '악마 명중률',
  'att-undead': '언데드 명중률'
};

const TYPE_BY_CODE = {
  helm: new Set(['helm', 'circ', 'pelt', 'phlm']),
  armor: new Set(['tors']),
  gloves: new Set(['glov']),
  boots: new Set(['boot']),
  belt: new Set(['belt']),
  shield: new Set(['shie', 'ashd', 'head']),
  amulet: new Set(['amul']),
  ring: new Set(['ring']),
  charm: new Set(['char', 'scha', 'mcha', 'lcha']),
  weapon: new Set([
    'axe', 'wand', 'club', 'scep', 'mace', 'hamm', 'swor', 'knif', 'tkni', 'taxe',
    'jave', 'spea', 'pole', 'staf', 'bow', 'xbow', 'tpot', 'h2h', 'h2h2',
    'orb', 'abow', 'aspe', 'ajav', 'blun', 'scri'
  ])
};

function resolveItemType(typeCode, typeMap) {
  if (!typeCode) return 'misc';
  const visited = new Set();
  let cur = typeCode;
  while (cur && !visited.has(cur)) {
    visited.add(cur);
    for (const [slot, codes] of Object.entries(TYPE_BY_CODE)) {
      if (codes.has(cur)) {
        return slot;
      }
    }
    const t = typeMap[cur];
    cur = t?.Equiv1 || t?.Equiv2 || null;
  }
  return 'weapon';
}

function buildBaseIndex(armor, weapons, misc) {
  const map = {};
  for (const src of [armor, weapons, misc]) {
    for (const row of Object.values(src)) {
      if (!row?.code) continue;
      map[row.code] = {
        name: row.name || row.code,
        type: row.type,
        str: row.reqstr || 0,
        dex: row.reqdex || 0
      };
    }
  }
  return map;
}

function buildSkillNames(skills) {
  const byId = {};
  for (const s of Object.values(skills)) {
    if (s?.Id == null) continue;
    byId[s.Id] = s['*Skill'] || s.skill || `Skill ${s.Id}`;
  }
  return byId;
}

function formatRange(min, max) {
  if (min == null && max == null) return '';
  if (min == null) return String(max);
  if (max == null || min === max) return String(min);
  return `${min}~${max}`;
}

function fillTooltip(tooltip, { min, max, par, skillName }) {
  let t = String(tooltip || '');
  const range = formatRange(min, max);
  // replace first # with range, remaining with par / skill
  let usedRange = false;
  t = t.replace(/#/g, () => {
    if (!usedRange && range !== '') {
      usedRange = true;
      return range;
    }
    if (skillName) return skillName;
    if (par != null) return String(par);
    return '#';
  });
  if (skillName && !t.includes(skillName) && /\[Skill\]/i.test(tooltip || '')) {
    t = t.replace(/\[Skill\]/gi, skillName);
  }
  t = t.replace(/\[Skill\]/gi, skillName || 'Skill');
  t = t.replace(/\[Class\]/gi, 'Class');
  t = t.replace(/\[Class Skill Tab\]/gi, 'Skill Tab');
  t = t.replace(/\[Returned\]/gi, 'Returned');
  return t.replace(/\s+/g, ' ').trim();
}

function formatOption(propCode, min, max, par, props, skillNames) {
  if (!propCode || propCode.startsWith('*') || /-Affix\d$/.test(propCode)) return null;
  const prop = props[propCode];
  const enTip = prop?.['*Tooltip'] || propCode;
  const skillName = (par != null && skillNames[par]) ? skillNames[par] : null;
  const en = fillTooltip(enTip, { min, max, par, skillName });
  const koBase = PROP_KO[propCode];
  if (koBase) {
    const range = formatRange(min, max);
    // value-less flags
    if (['indestruct', 'ethereal', 'nofreeze', 'half-freeze', 'ignore-ac', 'knock', 'noheal', 'rip', 'rep-quant'].includes(propCode)) {
      return `${koBase} (${en})`;
    }
    if (propCode === 'sock') return `소켓 ${range}개 (Socketed (${range}))`;
    if (['charged', 'hit-skill', 'gethit-skill', 'att-skill', 'kill-skill', 'death-skill', 'levelup-skill', 'aura'].includes(propCode)) {
      return `${koBase}: ${en}`;
    }
    if (range) return `${koBase} ${range} (${en})`;
    return `${koBase} (${en})`;
  }
  return en;
}

function collectProps(row, props, skillNames, prefix = '') {
  const out = [];
  for (let i = 1; i <= 12; i++) {
    const code = row[`${prefix}prop${i}`] || row[`aprop${i}a`];
    if (!code) continue;
    const min = row[`${prefix}min${i}`] ?? row[`amin${i}a`];
    const max = row[`${prefix}max${i}`] ?? row[`amax${i}a`];
    const par = row[`${prefix}par${i}`] ?? row[`apar${i}a`];
    // set bonus props use aprop
    const opt = formatOption(code, min, max, par, props, skillNames);
    if (opt) out.push(opt);
  }
  // set partial bonuses aprop1a.. 
  if (!prefix) {
    for (let i = 1; i <= 5; i++) {
      const code = row[`aprop${i}a`];
      if (!code) continue;
      const opt = formatOption(code, row[`amin${i}a`], row[`amax${i}a`], row[`apar${i}a`], props, skillNames);
      if (opt) out.push(`[세트] ${opt}`);
    }
  }
  return out;
}

function skipUnique(row) {
  if (!row?.index) return true;
  if (row.spawnable !== 1) return true;
  // category / placeholder rows
  if (/^Expansion$/i.test(row.index)) return true;
  return false;
}

function skipSet(row) {
  if (!row?.index) return true;
  if (row.spawnable !== 1) return true;
  return false;
}

function main() {
  const uniqueitems = load('uniqueitems.json');
  const setitems = load('setitems.json');
  const armor = load('armor.json');
  const weapons = load('weapons.json');
  const misc = load('misc.json');
  const itemtypes = load('itemtypes.json');
  const properties = load('properties.json');
  const skills = load('skills.json');

  const bases = buildBaseIndex(armor, weapons, misc);
  const skillNames = buildSkillNames(skills);
  const typeMap = itemtypes;

  let curatedByEn = {};
  if (fs.existsSync(CURATED)) {
    try {
      const cur = JSON.parse(fs.readFileSync(CURATED, 'utf8'));
      for (const it of cur.items || []) {
        if (it.nameEn) curatedByEn[it.nameEn.toLowerCase()] = it;
      }
    } catch {
      /* ignore */
    }
  }

  const items = [];
  const seen = new Set();

  for (const row of Object.values(uniqueitems)) {
    if (skipUnique(row)) continue;
    const nameEn = row.index;
    const id = slugify(nameEn);
    if (seen.has(id)) continue;
    seen.add(id);

    const code = row.code;
    const base = bases[code] || { name: row['*ItemName'] || code, type: null, str: 0, dex: 0 };
    const itemType = resolveItemType(base.type, typeMap);
    const curated = curatedByEn[nameEn.toLowerCase()];
    const popular = POPULAR_NAMES.has(nameEn) || curated?.popular === true || (curated?.tags || []).includes('국민템');

    const options = curated?.options?.length
      ? curated.options
      : collectProps(row, properties, skillNames);

    const req = { level: row['lvl req'] ?? null };
    if (base.str) req.str = base.str;
    if (base.dex) req.dex = base.dex;

    items.push({
      id,
      name: curated?.name || `${nameEn}`,
      nameEn,
      aliases: curated?.aliases || [],
      itemType: curated?.itemType || itemType,
      rarity: 'unique',
      base: curated?.base || `${base.name} (${code})`,
      requirements: curated?.requirements || req,
      options,
      tags: Array.from(new Set([...(curated?.tags || []), ...(popular ? ['인기'] : [])])),
      notes: curated?.notes || null,
      popular: Boolean(popular),
      verified: curated?.verified ?? false,
      verifiedAt: curated?.verifiedAt || null
    });
  }

  for (const row of Object.values(setitems)) {
    if (skipSet(row)) continue;
    const nameEn = row.index;
    const id = slugify(nameEn);
    if (seen.has(id)) continue;
    seen.add(id);

    const code = row.item || row.code;
    const base = bases[code] || { name: row['*ItemName'] || code, type: null, str: 0, dex: 0 };
    const itemType = resolveItemType(base.type, typeMap);
    const curated = curatedByEn[nameEn.toLowerCase()];
    const popular = POPULAR_NAMES.has(nameEn) || curated?.popular === true || (curated?.tags || []).includes('국민템');

    const options = curated?.options?.length
      ? curated.options
      : collectProps(row, properties, skillNames);

    const req = { level: row['lvl req'] ?? null };
    if (base.str) req.str = base.str;
    if (base.dex) req.dex = base.dex;

    items.push({
      id,
      name: curated?.name || `${nameEn}`,
      nameEn,
      aliases: curated?.aliases || [],
      itemType: curated?.itemType || itemType,
      rarity: 'set',
      setName: row.set || null,
      base: curated?.base || `${base.name} (${code})`,
      requirements: curated?.requirements || req,
      options,
      tags: Array.from(new Set([...(curated?.tags || []), '세트', ...(popular ? ['인기'] : [])])),
      notes: curated?.notes || (row.set ? `세트: ${row.set}` : null),
      popular: Boolean(popular),
      verified: curated?.verified ?? false,
      verifiedAt: curated?.verifiedAt || null
    });
  }

  // sort: popular first, then type, then name
  const typeOrder = ['helm', 'armor', 'gloves', 'boots', 'belt', 'shield', 'amulet', 'ring', 'weapon', 'charm', 'misc'];
  items.sort((a, b) => {
    if (a.popular !== b.popular) return a.popular ? -1 : 1;
    const ai = typeOrder.indexOf(a.itemType);
    const bi = typeOrder.indexOf(b.itemType);
    if (ai !== bi) return (ai === -1 ? 99 : ai) - (bi === -1 ? 99 : bi);
    return String(a.nameEn).localeCompare(String(b.nameEn));
  });

  // Official + community KO names: 한글명 (영문명)
  const localeNames = loadLocaleNames();
  if (Object.keys(localeNames).length) {
    const stats = applyNamesToItems(items, localeNames);
    console.log(
      `[items] KO locale applied: names=${stats.named}, bases=${stats.baseNamed}, sets=${stats.setNamed}, missing=${stats.missing.length}`
    );
  } else {
    for (const it of items) {
      if (it.popular && it.name && !it.name.includes('(') && it.nameEn && it.name !== it.nameEn) {
        it.name = `${it.name} (${it.nameEn})`;
      }
    }
    console.warn('[items] WARN locale files missing — English names kept');
  }

  const out = {
    schemaVersion: '1.0.0',
    gameId: 'diablo-2-resurrected',
    type: 'items',
    generatedAt: new Date().toISOString(),
    gameVersion: '2.7',
    source: {
      method: 'generated',
      raw: 'blizzhackers/d2data',
      note: '고유·세트 전량. 인기 항목은 popular·검수 옵션 병합. 옵션은 한글(있을 때)+영어 툴팁.'
    },
    items
  };

  fs.writeFileSync(OUT, JSON.stringify(out, null, 2) + '\n', 'utf8');
  const popularCount = items.filter((i) => i.popular).length;
  console.log(`[d2r] items.json 생성: 전체 ${items.length} (인기 ${popularCount}, 고유 ${items.filter((i) => i.rarity === 'unique').length}, 세트 ${items.filter((i) => i.rarity === 'set').length})`);
}

main();
