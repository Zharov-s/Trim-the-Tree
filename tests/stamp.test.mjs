// Метки версии ?v= должны совпадать с содержимым файлов, иначе браузер может смешать старые и новые css/js.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { computeVersion, stampedFiles, withVersion } from '../scripts/stamp.mjs';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

test('every local style, script and import carries the current version (run npm run stamp)', () => {
  const version = computeVersion(ROOT);
  for (const file of stampedFiles(ROOT)) {
    const text = readFileSync(join(ROOT, file), 'utf8');
    assert.equal(text, withVersion(text, version), `${file}: версия устарела, запустите npm run stamp`);
  }
  assert.match(readFileSync(join(ROOT, 'index.html'), 'utf8'), new RegExp(`js/main\\.js\\?v=${version}"`));
});

test('withVersion replaces an old version instead of adding a second one', () => {
  const src = "import { a } from './a.js?v=old1';\n<link href=\"css/app.css\">";
  assert.equal(withVersion(src, 'new2'), "import { a } from './a.js?v=new2';\n<link href=\"css/app.css?v=new2\">");
});
