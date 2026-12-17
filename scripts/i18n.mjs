// Keeps the English dictionaries in sync with the `t()` / `msg()` calls in src/.
//   npm run i18n           adds missing keys (empty value) and lists unused ones
//   npm run i18n -- --check   reports only, exits with 1 if translations are missing
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { parseSync } from 'rolldown/utils';

const DICTIONARY_DIR = 'src/lib/i18n/en';
/** New keys are appended here; move them to an area file if you like. */
const TARGET = `${DICTIONARY_DIR}/common.ts`;

function sourceFiles(dir) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const full = `${dir}/${entry.name}`;
    if (entry.isDirectory()) return sourceFiles(full);
    return /\.tsx?$/.test(entry.name) ? [full] : [];
  });
}

function visit(node, fn) {
  if (Array.isArray(node)) return node.forEach((child) => visit(child, fn));
  if (!node || typeof node !== 'object') return;
  if (typeof node.type === 'string') fn(node);
  Object.values(node).forEach((child) => visit(child, fn));
}

const parse = (file) => parseSync(file, fs.readFileSync(file, 'utf8')).program;

/** String literals a `t()` / `msg()` argument can evaluate to. */
function literals(node) {
  if (node?.type === 'Literal' && typeof node.value === 'string') return [node.value];
  if (node?.type === 'ConditionalExpression') {
    return [...literals(node.consequent), ...literals(node.alternate)];
  }
  if (node?.type === 'LogicalExpression') return [...literals(node.left), ...literals(node.right)];
  return [];
}

export function scan() {
  /** key -> first file that uses it */
  const used = new Map();
  for (const file of sourceFiles('src')) {
    if (file.startsWith(DICTIONARY_DIR)) continue;
    visit(parse(file), (node) => {
      if (node.type !== 'CallExpression' || !['t', 'msg'].includes(node.callee.name)) return;
      for (const key of literals(node.arguments[0])) {
        if (!used.has(key)) used.set(key, file);
      }
    });
  }

  /** key -> translation is an empty string */
  const defined = new Map();
  const duplicates = [];
  for (const file of sourceFiles(DICTIONARY_DIR)) {
    visit(parse(file), (node) => {
      if (node.type !== 'Property') return;
      const key = node.key.type === 'Literal' ? node.key.value : node.key.name;
      if (defined.has(key)) duplicates.push(key);
      defined.set(key, node.value.type === 'Literal' && node.value.value === '');
    });
  }

  const keys = [...used.keys()];
  return {
    missing: keys.filter((key) => !defined.has(key)).map((key) => ({ key, file: used.get(key) })),
    empty: keys.filter((key) => defined.get(key)),
    unused: [...defined.keys()].filter((key) => !used.has(key)),
    duplicates,
  };
}

const quote = (text) =>
  `'${text.replace(/\\/g, '\\\\').replace(/'/g, "\\'").replace(/\r/g, '\\r').replace(/\n/g, '\\n')}'`;

function addStubs(keys) {
  const source = fs.readFileSync(TARGET, 'utf8');
  const eol = source.includes('\r\n') ? '\r\n' : '\n';
  const end = source.lastIndexOf('};');
  const before = source.slice(0, end).trimEnd().replace(/([^{,])$/, '$1,');
  const stubs = keys.map((key) => `  ${quote(key)}: '',`).join(eol);
  fs.writeFileSync(TARGET, `${before}${eol}${stubs}${eol}${source.slice(end)}`);
}

if (import.meta.url === pathToFileURL(path.resolve(process.argv[1] ?? '')).href) {
  const check = process.argv.includes('--check');
  const { missing, empty, unused, duplicates } = scan();
  const section = (title, lines) => {
    if (lines.length) console.log(`${title} (${lines.length}):\n  ${lines.join('\n  ')}`);
  };

  section('Missing translations', missing.map(({ key, file }) => `${quote(key)}  ${file}`));
  section('Empty translations', empty.map(quote));
  section('Duplicate keys', duplicates.map(quote));
  section('Unused keys (not removed)', unused.map(quote));

  if (missing.length && !check) {
    addStubs(missing.map(({ key }) => key));
    console.log(`Added ${missing.length} empty entries to ${TARGET}. Fill in the English text.`);
  }
  if (!missing.length && !empty.length && !duplicates.length) console.log('Translations are complete.');
  else process.exitCode = 1;
}
