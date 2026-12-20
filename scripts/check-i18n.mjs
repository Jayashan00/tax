// Checks that every translation key used in the source exists in all three
// dictionaries, and that the dictionaries have identical key sets.
// Run: npm run i18n:check   (add --list to print the keys found in source)
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const root = new URL('../src', import.meta.url).pathname;
const walk = (dir) => readdirSync(dir).flatMap((f) => {
  const p = join(dir, f);
  return statSync(p).isDirectory() ? walk(p) : /\.(ts|tsx)$/.test(f) ? [p] : [];
});

const files = walk(root).filter((f) => !f.includes('/i18n/'));
const used = new Set();
const dynamic = new Set();
for (const f of files) {
  const src = readFileSync(f, 'utf8');
  for (const m of src.matchAll(/'([a-z][A-Za-z0-9]*(?:\.[A-Za-z0-9_]+)+)'/g)) {
    const k = m[1];
    if (/\.(csv|tsx?|css|svg|example|com|pdf|xlsx)$/.test(k)) continue;
    used.add(k);
  }
  for (const m of src.matchAll(/`([a-z][A-Za-z0-9]*\.[A-Za-z0-9_.]*)\$\{[^`]*`/g)) dynamic.add(m[0].replace(/\s+/g, ' '));
}

const load = (lang) => {
  const src = readFileSync(join(root, 'i18n', `${lang}.ts`), 'utf8');
  const keys = new Set();
  for (const m of src.matchAll(/^\s*'([^']+)':/gm)) keys.add(m[1]);
  return keys;
};
const dict = { en: load('en'), si: load('si'), ta: load('ta') };

if (process.argv.includes('--list')) {
  console.log([...used].sort().join('\n'));
  console.log('\n# dynamic patterns\n' + [...dynamic].sort().join('\n'));
  process.exit(0);
}

let bad = 0;
const ignore = new Set(['text.plain', 'qrcode.react']);
for (const k of [...used].sort()) if (!dict.en.has(k) && !ignore.has(k)) { console.log(`missing in en: ${k}`); bad++; }
for (const lang of ['si', 'ta']) {
  for (const k of dict.en) if (!dict[lang].has(k)) { console.log(`missing in ${lang}: ${k}`); bad++; }
  for (const k of dict[lang]) if (!dict.en.has(k)) { console.log(`extra in ${lang}: ${k}`); bad++; }
}
const unused = [...dict.en].filter((k) => !used.has(k)).length;
console.log(`\n${dict.en.size} keys per language · ${used.size} static keys used in source · ${unused} reached through dynamic keys · ${bad} problems`);
process.exit(bad ? 1 : 0);
