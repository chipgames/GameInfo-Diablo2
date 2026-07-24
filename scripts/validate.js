import Ajv from 'ajv';
import addFormats from 'ajv-formats';
import { readJson } from './utils/io.js';
import { dataPath, schemaPath } from './utils/paths.js';
import { log } from './utils/log.js';

const TARGETS = [
  { data: 'news.json', schema: 'news.schema.json' },
  { data: 'items.json', schema: 'items.schema.json' },
  { data: 'runes.json', schema: 'runes.schema.json' },
  { data: 'runewords.json', schema: 'runewords.schema.json' },
  { data: 'recipes.json', schema: 'recipes.schema.json' },
  { data: 'guides.json', schema: 'guides.schema.json' },
  { data: 'videos.json', schema: 'videos.schema.json' }
];

async function main() {
  const ajv = new Ajv({ allErrors: true, strict: false });
  addFormats(ajv);

  let failures = 0;

  for (const target of TARGETS) {
    let schema;
    let data;
    try {
      schema = await readJson(schemaPath(target.schema));
    } catch (err) {
      log.error(`스키마 로드 실패: ${target.schema} — ${err.message}`);
      failures++;
      continue;
    }
    try {
      data = await readJson(dataPath(target.data));
    } catch (err) {
      log.error(`데이터 로드 실패: ${target.data} — ${err.message}`);
      failures++;
      continue;
    }

    const validate = ajv.compile(schema);
    const ok = validate(data);
    if (ok) {
      const count = Array.isArray(data.items) ? data.items.length : 0;
      log.info(`OK  ${target.data} (items: ${count})`);
    } else {
      failures++;
      log.error(`FAIL ${target.data}`);
      for (const e of validate.errors ?? []) {
        log.error(`   ${e.instancePath || '/'} ${e.message}`);
      }
    }
  }

  if (failures > 0) {
    log.error(`검증 실패: ${failures}개 파일`);
    process.exitCode = 1;
  } else {
    log.info('모든 데이터 검증 통과');
  }
}

main().catch((err) => {
  log.error(err);
  process.exitCode = 1;
});
