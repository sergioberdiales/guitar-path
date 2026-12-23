// The version covers both Vite bundles and files copied verbatim from public/.
// A change confined to a lesson must also install a new offline edition.
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync, writeFileSync } from 'node:fs';

const worker = readFileSync('src/worker.js', 'utf8');
const files = readdirSync('dist', { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile() && entry.name !== 'sw.js')
  .map((entry) => (entry.parentPath + '/' + entry.name).replaceAll('\\', '/').replace(/^dist\//, ''))
  .sort();
const hash = createHash('sha256').update(worker);
for (const path of files) hash.update(path).update(readFileSync('dist/' + path));
const version = hash.digest('hex').slice(0, 16);
const config = `const version = '${version}';\nconst files = ${JSON.stringify(files)};\n`;
writeFileSync('dist/sw.js', config + worker);
console.log(`Offline · ${files.length} files · ${version}`);
