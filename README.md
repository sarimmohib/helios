# HELIOS — A Portfolio You Orbit

A 3D solar-system portfolio built by **Muhammad Haider Abdullah** ([@mhaiderabdullah0-eng](https://github.com/mhaiderabdullah0-eng)) — the main creator. Contributions by **Sarim Mohib** ([@sarimmohib](https://github.com/sarimmohib)).

This repository is the static, GitHub-Pages-ready build. There's no build step needed to deploy: the served files (HTML, CSS, minified JS, vendor libs and world builds) are already committed.

## Run locally

```bash
node server.mjs
```

Then open http://localhost:8123. `server.mjs` is only for local development; GitHub Pages serves the static files directly.

## What's here

- `index.html`, `styles.min.css`, `js/`, `vendor/`, `fonts/` — the solar-system shell.
- `worlds/*/dist/` — each world's built page.
- `portals/haider/` and `portals/console/` — the biography and console pages.
- `audio/` — per-star music beds and the system bed.
- `WORLDS.md` — world/source mapping, music assignments and maintenance notes.

Portals use relative paths, so the site works both at the domain root and at a project Pages path like `https://sarimmohib.github.io/helios/`.

## Handing over

The main creator, @mhaiderabdullah0-eng, has write access and can take over directly. Keep the credit order in this README and in commit messages: Haider is the creator; Sarim is a contributor.

## Notes

- Images are hosted in the companion repository `helios-assets` and referenced by URL, which keeps this repo light.
- Portal pages are prefetched one at a time while the browser is idle, so clicking a world feels faster.
