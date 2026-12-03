/*
  Версия файлов для кэша браузера. Страница собрана из ES-модулей без сборщика, и браузер (или GitHub Pages
  с его 10-минутным кэшем) мог отдать новый index.html со старыми css/js - тогда раскладка рассыпалась.
  Скрипт считает одну версию по содержимому index.html, css/ и js/ и дописывает ?v=версия ко всем
  локальным стилям, скриптам и импортам. Любая правка меняет версию, и браузер берёт все файлы заново.
  Запуск: npm run stamp (тест tests/stamp.test.mjs напоминает, если забыть).
*/
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync, readdirSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..');

/** Импорты модулей: from './x.js' или from './x.js?v=…'. */
const IMPORT_RE = /(from\s+'\.\/[\w-]+\.js)(?:\?v=\w*)?(')/g;
/** Локальные стили и скрипты в index.html. */
const HTML_RE = /((?:href|src)="(?:css|js|vendor)\/[\w.-]+\.(?:css|js))(?:\?v=\w*)?(")/g;

const strip = (text) => text.replace(IMPORT_RE, '$1$2').replace(HTML_RE, '$1$2');

/** @param {string} root @returns {string[]} пути файлов, которые входят в версию */
export function stampedFiles(root = ROOT) {
  const list = (dir, ext) => readdirSync(join(root, dir)).filter((f) => f.endsWith(ext)).sort().map((f) => join(dir, f));
  return ['index.html', ...list('css', '.css'), ...list('js', '.js')];
}

/** Версия - начало sha256 от файлов без самих меток ?v=, поэтому она не зависит от прошлой версии. */
export function computeVersion(root = ROOT) {
  const hash = createHash('sha256');
  for (const file of stampedFiles(root)) hash.update(file).update('\0').update(strip(readFileSync(join(root, file), 'utf8')));
  return hash.digest('hex').slice(0, 10);
}

/** Текст файла с проставленной версией. */
export function withVersion(text, version) {
  return text.replace(IMPORT_RE, `$1?v=${version}$2`).replace(HTML_RE, `$1?v=${version}$2`);
}

/** Проставляет версию во все файлы; возвращает её. */
export function stamp(root = ROOT) {
  const version = computeVersion(root);
  for (const file of stampedFiles(root)) {
    const path = join(root, file);
    const text = readFileSync(path, 'utf8');
    const next = withVersion(text, version);
    if (next !== text) writeFileSync(path, next);
  }
  return version;
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  process.stdout.write(`версия файлов: ${stamp()}\n`);
}
