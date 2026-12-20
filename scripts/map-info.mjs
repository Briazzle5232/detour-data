// Reads a PMTiles file's header and writes what the app shows about it.
//   node scripts/map-info.mjs <file.pmtiles> <id> <name> <url> > info.json
import { openSync, readSync, statSync } from 'node:fs';

export function readHeader(buf) {
  if (buf.toString('utf8', 0, 7) !== 'PMTiles' || buf[7] !== 3) throw new Error('not a PMTiles v3 file');
  const e7 = (o) => buf.readInt32LE(o) / 1e7;
  return {
    minzoom: buf[100], maxzoom: buf[101],
    bounds: [e7(102), e7(106), e7(110), e7(114)], // west, south, east, north
  };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const [file, id, name, url] = process.argv.slice(2);
  const buf = Buffer.alloc(127);
  const fd = openSync(file, 'r');
  readSync(fd, buf, 0, 127, 0);
  const h = readHeader(buf);
  console.log(JSON.stringify({ id, name, url, bytes: statSync(file).size, built: new Date().toISOString().slice(0, 10), ...h }));
}
