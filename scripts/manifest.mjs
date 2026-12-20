// Merges the info files of maps built in this run into maps.json, keeping
// the entries of states that were not rebuilt.
//   node scripts/manifest.mjs <old maps.json or -> <dir of info files> > maps.json
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join } from 'node:path';

const [oldPath, dir] = process.argv.slice(2);
const old = oldPath !== '-' && existsSync(oldPath) ? JSON.parse(readFileSync(oldPath, 'utf8')).maps : [];
const byId = new Map(old.map((m) => [m.id, m]));
if (existsSync(dir)) {
  for (const f of readdirSync(dir, { recursive: true })) {
    if (String(f).endsWith('.json')) {
      const m = JSON.parse(readFileSync(join(dir, String(f)), 'utf8'));
      byId.set(m.id, m);
    }
  }
}
const maps = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
console.log(JSON.stringify({ v: 1, schema: 'openmaptiles', updated: new Date().toISOString(), maps }, null, 1));
