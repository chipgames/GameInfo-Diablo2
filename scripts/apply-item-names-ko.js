#!/usr/bin/env node
/**
 * Apply Blizzard official Korean item names as: 한글명 (영문명)
 * Usage:
 *   node scripts/apply-item-names-ko.js [extract.md]
 * If extract path is given, writes data/locale/item-names-ko.json then updates items.json.
 * If omitted, uses existing locale file.
 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA_DIR } from './utils/paths.js';
import { readJsonSync, writeJson } from './utils/io.js';
import { log } from './utils/log.js';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const LOCALE_PATH = path.join(DATA_DIR, 'locale', 'item-names-ko.json');
const LOCALE_EXTRA_PATH = path.join(DATA_DIR, 'locale', 'item-names-ko-extra.json');
const ITEMS_PATH = path.join(DATA_DIR, 'items.json');

/** Merge base + community/RotW Korean name overrides. */
export function loadLocaleNames() {
  const names = {};
  if (fs.existsSync(LOCALE_PATH)) {
    Object.assign(names, readJsonSync(LOCALE_PATH).names || {});
  }
  if (fs.existsSync(LOCALE_EXTRA_PATH)) {
    Object.assign(names, readJsonSync(LOCALE_EXTRA_PATH).names || {});
  }
  return names;
}

export function bilingual(ko, en) {
  if (!en) return ko || '';
  if (!ko || ko === en) return en;
  if (/[\uAC00-\uD7A3]/.test(en) && en.includes('(')) return en;
  if (ko.includes('(') && ko.includes(en)) return ko;
  return `${ko} (${en})`;
}

export function englishOnly(value) {
  if (!value || typeof value !== 'string') return '';
  const m = value.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (m && /[\uAC00-\uD7A3]/.test(m[1])) return m[2].trim();
  return value.trim();
}

export function parseBase(base) {
  if (!base) return { en: '', code: '' };
  const raw = String(base).trim();
  // Already: 한글 (English) (code)
  const triple = raw.match(/^(.+?)\s*\(([^)]+)\)\s*\(([a-z0-9]+)\)\s*$/i);
  if (triple && /[\uAC00-\uD7A3]/.test(triple[1])) {
    return { en: triple[2].trim(), code: triple[3].trim() };
  }
  const m = raw.match(/^(.+?)\s*\(([^)]+)\)\s*$/);
  if (!m) return { en: englishOnly(raw), code: '' };
  const left = m[1].trim();
  const right = m[2].trim();
  if (/[\uAC00-\uD7A3]/.test(left)) {
    const enFromLeft = englishOnly(left);
    return {
      en: enFromLeft || (/^[a-z0-9]+$/i.test(right) ? left : right),
      code: /^[a-z0-9]+$/i.test(right) ? right : ''
    };
  }
  return {
    en: left,
    code: /^[a-z0-9]+$/i.test(right) ? right : ''
  };
}

export function loadNamesFromExtract(extractPath) {
  const text = fs.readFileSync(extractPath, 'utf8');
  const names = {};
  for (const line of text.split(/\n/)) {
    const m = line.match(/^\|\s*(.+?)\s*\|\s*(.+?)\s*\|\s*$/);
    if (!m) continue;
    const en = m[1].trim();
    const ko = m[2].trim();
    if (!en || !ko || en === '영문명' || ko === '한글명' || /^-+$/.test(en)) continue;
    names[en] = ko;
  }
  return names;
}

/** d2data index 오타 → 공식 영문명 (item-names.json) */
const NAME_ALIASES = {
  'Blinkbats Form': "Blinkbat's Form",
  "Bloodraven's Charge": "Blood Raven's Charge",
  Bonesob: 'Bonesnap',
  "Bul Katho's Wedding Band": "Bul-Kathos' Wedding Band",
  Cerebus: "Cerebus' Bite",
  "Cow King's Hoofs": "Cow King's Hooves",
  'Culwens Point': "Culwen's Point",
  Cutthroat1: "Bartuc's Cut-Throat",
  'Darkforge Spawn': 'Darkforce Spawn',
  Deathcleaver: 'Death Cleaver',
  "Deaths's Web": "Death's Web",
  Demonlimb: 'Demon Limb',
  'Dimoaks Hew': "Dimoak's Hew",
  Djinnslayer: 'Djinn Slayer',
  Doomspittle: 'Doomslinger',
  Earthshifter: 'Earth Shifter',
  Fathom: "Death's Fathom",
  'Fechmars Axe': 'Axe of Fechmar',
  "Gheed's Wager": "Gheed's Fortune",
  Giantskull: 'Giant Skull',
  Gloomstrap: "Gloom's Trap",
  'Godstrike Arch': 'Widowmaker',
  Gorerider: 'Gore Rider',
  'Griswolds Edge': "Griswold's Edge",
  "Griswolds's Redemption": "Griswold's Redemption",
  Gutsiphon: 'Gut Siphon',
  "Haemosu's Adament": "Haemosu's Adamant",
  "Headhunter's Glory": "Head Hunter's Glory",
  "Heaven's Taebaek": "Taebaek's Glory",
  "Hwanin's Seal": "Hwanin's Blessing",
  Ironpelt: 'Iron Pelt',
  Ironward: "Astreon's Iron Ward",
  'Iros Torch': 'Torch of Iro',
  Jadetalon: 'Jade Talon',
  "Kerke's Sanctuary": "Gerke's Sanctuary",
  KhalimFlail: "Khalim's Flail",
  'Kinemils Awl': "Kinemil's Awl",
  'Krintizs Skewer': 'Skewer of Krintiz',
  Lavagout: 'Lava Gout',
  'Lazarus Spire': 'Spire of Lazarus',
  'Lenyms Cord': 'Lenymo',
  Maelstromwrath: 'Maelstrom',
  "McAuley's Paragon": "Sander's Paragon",
  "McAuley's Riprap": "McAuley's Basis",
  Mindrend: 'Brainhew',
  'Mosers Blessed Circle': "Moser's Blessed Circle",
  'Peasent Crown': 'Peasant Crown',
  Piercerib: 'Skystrike',
  "Pompe's Wrath": "Pompeii's Wrath",
  Pullspite: 'Hellcast',
  'Pus Spiter': 'Pus Spitter',
  "Que-Hegan's Wisdon": "Que-Hegan's Wisdom",
  "Radimant's Sphere": "Radament's Sphere",
  Razoredge: "Razor's Edge",
  'Rixots Keen': "Rixot's Keen",
  Runemaster: 'Rune Master',
  Shadowdancer: 'Shadow Dancer',
  Shadowkiller: 'Shadow Killer',
  'Skin of the Flayerd One': 'Skin of the Flayed One',
  Skullcollector: 'Skull Collector',
  Souldrain: 'Soul Drainer',
  Spiritforge: 'Spirit Forge',
  Spiritkeeper: 'Spirit Keeper',
  'Spiritual Custodian': 'Dark Adherent',
  'Steel Carapice': 'Steel Carapace',
  Steelpillar: 'Steel Pillar',
  Steelshade: 'Steel Shade',
  SuperKhalimFlail: "Khalim's Will",
  "Tal Rasha's Fire-Spun Cloth": "Tal Rasha's Fine-Spun Cloth",
  "Tal Rasha's Howling Wind": "Tal Rasha's Guardianship",
  'The Atlantian': 'The Atlantean',
  'The Chieftan': 'The Chieftain',
  'The Generals Tan Do Li Ga': "The General's Tan Do Li Ga",
  'The Humongous': 'Humongous',
  'The Minataur': 'The Minotaur',
  'The Reedeemer': 'The Redeemer',
  "Thudergod's Vigor": "Thundergod's Vigor",
  'Umes Lament': "Ume's Lament",
  'Unique Warlock Helm': 'Darksight Helm',
  'Valkiry Wing': 'Valkyrie Wing',
  Vampiregaze: 'Vampire Gaze',
  Venomsward: 'Venom Ward',
  "Verdugo's Hearty Cord": "Verdungo's Hearty Cord",
  'Victors Silk': 'Silks of the Victor',
  'War Bonnet': "Biggin's Bonnet",
  Wartraveler: 'War Traveler',
  'Whichwild String': 'Witchwild String',
  "Wihtstan's Guard": "Whitstan's Guard",
  Wisp: 'Wisp Projector',
  Wraithflight: 'Wraith Flight',
  // RotW / community index fixes
  "Ars Al'Diablolos": "Ars Al'Diabolos",
  'Irices Shard': 'Spectral Shard',
  'PreCrafted Black Cleft': 'Black Cleft',
  'PreCrafted Bone Break': 'Bone Break',
  'PreCrafted Cold Rupture': 'Cold Rupture',
  'PreCrafted Crack of the Heavens': 'Crack of the Heavens',
  'PreCrafted Flame Rift': 'Flame Rift',
  'PreCrafted Rotting Fissure': 'Rotting Fissure'
};

function normalizeKey(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[''`´]/g, '')
    .replace(/[^a-z0-9]+/g, '');
}

let normalizedIndex = null;

function buildNormalizedIndex(names) {
  const map = new Map();
  for (const en of Object.keys(names || {})) {
    const n = normalizeKey(en);
    if (!map.has(n)) map.set(n, en);
  }
  return map;
}

export function resolveOfficialEn(names, en) {
  if (!en) return '';
  if (NAME_ALIASES[en]) return NAME_ALIASES[en];
  if (names[en]) return en;
  const lower = en.toLowerCase();
  for (const k of Object.keys(names || {})) {
    if (k.toLowerCase() === lower) return k;
  }
  if (!normalizedIndex) normalizedIndex = buildNormalizedIndex(names);
  return normalizedIndex.get(normalizeKey(en)) || '';
}

export function resolveKo(names, en) {
  if (!en || !names) return '';
  const official = resolveOfficialEn(names, en) || en;
  if (names[official]) return names[official];
  if (names[en]) return names[en];
  return '';
}

export function applyNamesToItems(items, names) {
  normalizedIndex = buildNormalizedIndex(names);
  let named = 0;
  let baseNamed = 0;
  let setNamed = 0;
  const missing = [];

  for (const item of items || []) {
    const rawEn = item.nameEn || englishOnly(item.name);
    const officialEn = resolveOfficialEn(names, rawEn) || rawEn;
    const koName = resolveKo(names, rawEn);
    if (koName) {
      item.name = bilingual(koName, officialEn);
      named += 1;
    } else if (rawEn && !/[\uAC00-\uD7A3]/.test(item.name || '')) {
      missing.push(rawEn);
    }

    if (item.base) {
      const { en, code } = parseBase(item.base);
      const koBase = resolveKo(names, en);
      const officialBase = resolveOfficialEn(names, en) || en;
      if (koBase && officialBase) {
        item.base = code
          ? `${bilingual(koBase, officialBase)} (${code})`
          : bilingual(koBase, officialBase);
        baseNamed += 1;
      }
    }

    if (item.setName) {
      const enSet = englishOnly(item.setName);
      const koSet = resolveKo(names, enSet);
      const officialSet = resolveOfficialEn(names, enSet) || enSet;
      if (koSet) {
        item.setName = bilingual(koSet, officialSet);
        setNamed += 1;
      }
    }
  }

  return { named, baseNamed, setNamed, missing: [...new Set(missing)].sort() };
}

async function main() {
  const extractArg = process.argv[2];

  if (extractArg && fs.existsSync(extractArg)) {
    const extracted = loadNamesFromExtract(extractArg);
    await writeJson(LOCALE_PATH, {
      schemaVersion: '1.0.0',
      source: 'D2R item-names.json (koKR) community extract',
      note: 'Blizzard official Korean item name strings',
      count: Object.keys(extracted).length,
      names: extracted
    });
    log.info(
      `locale written: ${Object.keys(extracted).length} names → ${path.relative(path.join(__dirname, '..'), LOCALE_PATH)}`
    );
  } else if (!fs.existsSync(LOCALE_PATH) && !fs.existsSync(LOCALE_EXTRA_PATH)) {
    throw new Error('Provide extract path or create data/locale/item-names-ko.json');
  }

  const names = loadLocaleNames();
  log.info(`locale loaded: ${Object.keys(names).length} names (base + extra)`);

  const data = readJsonSync(ITEMS_PATH);
  const stats = applyNamesToItems(data.items, names);
  await writeJson(ITEMS_PATH, data);

  log.info(
    `applied KO names: items=${stats.named}, bases=${stats.baseNamed}, sets=${stats.setNamed}, missing=${stats.missing.length}`
  );
  if (stats.missing.length) {
    log.warn(`missing samples: ${stats.missing.slice(0, 25).join(', ')}`);
  }
}

const isDirect = process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isDirect) {
  main().catch((err) => {
    log.error(err.message || err);
    process.exit(1);
  });
}
