# HELIOS — source world links

This is a copy of the 0a224009 HELIOS portfolio with the supplied source zips linked into `worlds/`.

| World folder | Portal | Source zip |
| --- | --- | --- |
| `sands-of-sovereignty` | `/sands/` | `sands-of-sovereignty.zip` |
| `aetherium-vault-—-file000` | `/aetherium/` | `aetherium-vault-—-file000.zip` |
| `terre-battue-—-clay-court-tennis-&-athletic-motivation (1)` | `/terre/` | `terre-battue-—-clay-court-tennis-&-athletic-motivation (1).zip` |
| `bucket-list` | `/bucket-list/` | `remix-orbital-atlas.zip` (the traveling world) |
| `photography` | `/photography/` | `nocturne-—-atmospheric-photography-&-visual-craft.zip` |

The duplicate `terre-battue-—-clay-court-tennis-&-athletic-motivation.zip` is archived in `source-zips/` but is not mounted as a separate world; the `(1)` version is the superset used by the `terre` world. All six supplied zips are archived in `source-zips/`.

Only bodies with a working portal are shown: the sun (biography), Beacon (console), and the five worlds above. Planets without a linked page (ECHO, PRISM, NOVA, VOYAGE, FORGE) were removed from `js/config.js`; the five worlds were moved from orbits 76–118 into the vacated orbits 22, 30, 39, 50 and 63, and the default camera zoom was tightened to 130 so the system no longer looks empty.

The photography world loads 22 tiny WebP previews (`public/assets/aistudio/low/`, ~0.1 MB total) immediately, then upgrades each plate to its full JPEG on a staggered timer or instantly when clicked. Its portal has `quickPortal: true` in `js/config.js`: a shorter focus flight (0.75s) and reveal (0.45s) start at 30% of the flight; Google Fonts are loaded non-blocking. Measured portal-open time dropped from ~2.3s to ~0.75s. The source lives in `worlds/photography/src/`; after edits, rebuild with `node node_modules/vite/bin/vite.js build --base=./` from that folder and rerun `node patch-worlds.mjs` from the project root.

Music lives in `audio/` and is served as `audio/mpeg`. `SYSTEM.systemMusic` in `js/config.js` is the solar-system bed; bodies use a `music` field for their own bed. `AudioEngine` in `js/main.js` uses two `<audio>` elements and a 520 ms crossfade so transitions never cut abruptly: system track on load, planet track only while that planet is focused, and system track on return. When a planet opens or closes, the current bed is faded out and the next bed starts after a 2.4 second pause; rapid switches cancel the pending change. The sound button mutes and unmutes music. The Terre world's image URLs are normalized to `./src/assets/images/...` by `patch-worlds.mjs`, and the server sends `no-cache` so corrected bundles are never served stale.

| View | Track | Segment |
| --- | --- | --- |
| Solar system | Runaway (Orchestral Version) — AURORA | 0:48–2:00 |
| SOL | Reflections — The Neighbourhood | 0:40–1:30 |
| BUCKET LIST | Just Keep Watching — Tate McRae | 0:18–1:15 |
| TERRE | Way Down We Go — KALEO | 1:30–2:25 |
| PHOTOGRAPHY | Guddiyan — Aashir Wajahat & Sabaat Batin | 0:30–1:20 |

The remaining downloaded tracks (`matrix.mp3`, `loser.mp3`) are not assigned.

Run with: `node server.mjs` (default http://localhost:8123).
