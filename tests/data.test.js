import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const DATA_DIR = path.join(ROOT, 'data');

const DATA_FILES = [
  'news.json', 'items.json', 'runes.json', 'runewords.json',
  'recipes.json', 'guides.json', 'videos.json'
];

test('모든 데이터 파일이 유효한 JSON이며 gameId가 고정값이다', () => {
  for (const file of DATA_FILES) {
    const raw = readFileSync(path.join(DATA_DIR, file), 'utf8');
    const data = JSON.parse(raw);
    assert.equal(data.gameId, 'diablo-2-resurrected', `${file} gameId`);
    assert.ok(Array.isArray(data.items), `${file} items 배열`);
  }
});

test('모든 스키마 파일이 유효한 JSON이다', () => {
  const schemaDir = path.join(DATA_DIR, 'schema');
  const files = readdirSync(schemaDir).filter((f) => f.endsWith('.json'));
  assert.ok(files.length >= 7, '스키마 파일 7개 이상');
  for (const file of files) {
    JSON.parse(readFileSync(path.join(schemaDir, file), 'utf8'));
  }
});
