// Saves every photograph listed in src/lib/photos.json into public/photos/
// and switches the site to serve those copies instead of loading them from
// Unsplash. Run once on your own machine:  npm run photos:download
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const manifestPath = `${root}src/lib/photos.json`;
const manifest = JSON.parse(readFileSync(manifestPath, 'utf8'));
const outDir = `${root}public/photos`;
mkdirSync(outDir, { recursive: true });

let failed = 0;
for (const [key, p] of Object.entries(manifest.photos)) {
  const url = `${p.src}?auto=format&fit=crop&w=2000&q=78&fm=jpg`;
  try {
    const res = await fetch(url);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const bytes = Buffer.from(await res.arrayBuffer());
    writeFileSync(`${outDir}/${p.id}.jpg`, bytes);
    console.log(`saved  ${p.id}.jpg  ${(bytes.length / 1024).toFixed(0)} KB  — ${p.by}`);
  } catch (e) {
    failed++;
    console.log(`FAILED ${key}: ${e.message}  (${p.page})`);
  }
}

if (failed) {
  console.log(`\n${failed} photo(s) could not be downloaded. The site still loads them from Unsplash; nothing was changed.`);
  process.exit(1);
}
manifest.selfHosted = true;
writeFileSync(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
console.log('\nAll photos saved to public/photos. photos.json now has "selfHosted": true — commit both and redeploy.');
