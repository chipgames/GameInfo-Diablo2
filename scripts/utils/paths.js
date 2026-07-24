import { fileURLToPath } from 'node:url';
import path from 'node:path';

const here = path.dirname(fileURLToPath(import.meta.url));

export const ROOT = path.resolve(here, '..', '..');
export const CONFIG_DIR = path.join(ROOT, 'config');
export const DATA_DIR = path.join(ROOT, 'data');
export const SCHEMA_DIR = path.join(DATA_DIR, 'schema');
export const SRC_DIR = path.join(ROOT, 'src');
export const PUBLIC_DIR = path.join(ROOT, 'public');
export const IMAGES_DIR = path.join(ROOT, 'images');

export const DATA_FILES = {
  news: 'news.json',
  items: 'items.json',
  runes: 'runes.json',
  runewords: 'runewords.json',
  recipes: 'recipes.json',
  guides: 'guides.json',
  videos: 'videos.json'
};

export function dataPath(name) {
  return path.join(DATA_DIR, name);
}

export function schemaPath(name) {
  return path.join(SCHEMA_DIR, name);
}

export function configPath(name) {
  return path.join(CONFIG_DIR, name);
}
