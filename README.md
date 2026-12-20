# detour-data

Data for the [Detour](https://github.com/Briazzle5232/detour-nav) navigation app,
built by GitHub Actions from OpenStreetMap. Nothing here is personal: only public map
data and the scripts that build it.

## What is published

| File | Where | Built |
| --- | --- | --- |
| `cameras.json.gz`: every license plate reader (`surveillance:type=ALPR`) in OpenStreetMap | `data` branch, `https://raw.githubusercontent.com/Briazzle5232/detour-data/data/cameras.json.gz` | daily, [`cameras.yml`](.github/workflows/cameras.yml) |
| `cameras-meta.json`: count, Flock count, size, build time | `data` branch | daily |
| `<state>.pmtiles`: offline map of one US state (OpenMapTiles schema, zoom 0-14) | release [`maps`](../../releases/tag/maps) | monthly, [`maps.yml`](.github/workflows/maps.yml) |
| `maps.json`: list of state maps with size, bounds and address | `data` branch | after each map build |

The `data` branch is rewritten as a single commit on each publish, so the repository
does not grow every day.

### Camera file format (v1)

Gzipped JSON: `{ v: 1, generated, count, keys, strings, rows }`. Each row is
`[id, lat, lon, ...values]`: `id` is the OSM id with `n` (node) or `w` (way) in front,
and each value is the 1-based index in `strings` of the tag named by the same
position in `keys` (0 = tag not set; trailing zeros are left out). Kept tags:
direction, camera:direction, manufacturer, brand, their wikidata ids, operator,
start_date and surveillance:zone.

## Running the builds

- Cameras run every day at 09:17 UTC, maps on the 3rd of each month. Both can be
  started by hand under **Actions** → the workflow → **Run workflow**. The maps
  workflow takes state ids (`rhode-island colorado`) or `all`.
- Map builds use [Planetiler](https://github.com/onthegomap/planetiler) with Geofabrik
  state extracts; the shared inputs (coastlines, lakes, Natural Earth) are cached for
  the month. A state over 2 GB (the release file limit) is rebuilt to zoom 13.
- Tests: `node --test test/*.test.mjs`.

## Licenses

Map and camera data © OpenStreetMap contributors, under the
[Open Database License](https://www.openstreetmap.org/copyright). Map files follow the
[OpenMapTiles](https://openmaptiles.org) schema (BSD-3 / CC-BY 4.0 design). Scripts in
this repository: MIT.
