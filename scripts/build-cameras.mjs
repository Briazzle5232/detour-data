// Downloads every license plate reader (ALPR) camera mapped in OpenStreetMap
// and writes one compact, gzipped file for the Detour app.
//
//   node scripts/build-cameras.mjs out/            (downloads from Overpass)
//   node scripts/build-cameras.mjs out/ input.json (builds from a saved answer)
//
// Output: out/cameras.json.gz and out/cameras-meta.json. Format (version 1):
//   { v: 1, generated, count, keys: [tag keys], strings: [tag values],
//     rows: [[id, lat, lon, value index + 1 for each key (0 = no value)...]] }
// id is the OSM id with "n" (node) or "w" (way) in front. Trailing zeros of a
// row are left out. The app turns each row back into an OSM element.

import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gzipSync } from 'node:zlib';
import { join } from 'node:path';

export const KEYS = [
  'direction', 'camera:direction', 'manufacturer', 'brand', 'manufacturer:wikidata', 'brand:wikidata',
  'operator', 'start_date', 'surveillance:zone',
];
const ENDPOINTS = [
  'https://overpass-api.de/api/interpreter',
  'https://overpass.private.coffee/api/interpreter',
  'https://maps.mail.ru/osm/tools/overpass/api/interpreter',
];
export const QUERY = '[out:json][timeout:900];(node["surveillance:type"="ALPR"];way["surveillance:type"="ALPR"];);out center tags;';

async function download() {
  let last;
  for (const url of ENDPOINTS) {
    for (let attempt = 1; attempt <= 2; attempt++) {
      try {
        console.log(`asking ${url} (try ${attempt})`);
        const res = await fetch(url, {
          method: 'POST',
          headers: { 'Content-Type': 'application/x-www-form-urlencoded', 'User-Agent': 'detour-data camera build (github.com/Briazzle5232/detour-data)' },
          body: 'data=' + encodeURIComponent(QUERY),
          signal: AbortSignal.timeout(20 * 60e3),
        });
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const json = await res.json();
        if (json.remark && /error|timed out|memory/i.test(json.remark)) throw new Error(json.remark);
        return json;
      } catch (e) {
        last = e;
        console.log(`  failed: ${e.message}`);
        await new Promise((r) => setTimeout(r, 30e3));
      }
    }
  }
  throw last;
}

export function compact(json, generated = new Date().toISOString()) {
  const strings = [], index = new Map();
  const str = (s) => {
    if (!index.has(s)) { index.set(s, strings.length); strings.push(s); }
    return index.get(s) + 1;
  };
  const rows = [];
  const seen = new Set();
  for (const el of json.elements || []) {
    const lat = el.lat ?? el.center?.lat, lon = el.lon ?? el.center?.lon;
    if (lat == null || lon == null || !el.tags) continue;
    const id = (el.type === 'way' ? 'w' : 'n') + el.id;
    if (seen.has(id)) continue;
    seen.add(id);
    const row = [id, Math.round(lat * 1e6) / 1e6, Math.round(lon * 1e6) / 1e6];
    for (const k of KEYS) row.push(el.tags[k] != null ? str(String(el.tags[k])) : 0);
    while (row.length > 3 && row[row.length - 1] === 0) row.pop();
    rows.push(row);
  }
  rows.sort((a, b) => a[1] - b[1] || a[2] - b[2]);
  return { v: 1, generated, count: rows.length, keys: KEYS, strings, rows };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const out = process.argv[2] || 'out';
  const input = process.argv[3];
  mkdirSync(out, { recursive: true });
  const json = input ? JSON.parse(readFileSync(input, 'utf8')) : await download();
  const data = compact(json);
  if (!input && data.count < 1000) throw new Error(`only ${data.count} cameras: refusing to publish a broken download`);
  const body = JSON.stringify(data);
  const gz = gzipSync(body, { level: 9 });
  writeFileSync(join(out, 'cameras.json.gz'), gz);
  const flock = data.rows.filter((r) => r.slice(3).some((v) => v && /flock|Q108485435/i.test(data.strings[v - 1]))).length;
  const meta = { v: 1, generated: data.generated, count: data.count, flock, bytes: gz.length, rawBytes: body.length };
  writeFileSync(join(out, 'cameras-meta.json'), JSON.stringify(meta, null, 1) + '\n');
  console.log(meta);
}
