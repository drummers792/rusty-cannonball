# Rusty — The Pirate Cannonball

A Dizzy-inspired flip-screen adventure in a single HTML file. Open `index.html` (or host on GitHub Pages for iPad/iPhone).

- Left/Right or A/D: walk · Space/Up: jump (hold for height; steer in the air) · Up/Down: climb · E/Enter: pick up, use, drop, or talk · M: mute
- Touch buttons appear on phones and tablets.

Explore 22 rooms, rescue the Cannonball Crew from Admiral Ironclad, and bring the stolen treasure home. You can carry three items; the optional doubloons don't take up space.

Build: `python3 tools/build.py` inlines `art/*.png`, `art/bg/*.jpg`, and `src/game.js` into `index.html`.
Sprites are cut from the reference sheets with `tools/make_sprites.py`.

Route test: serve the repo with `python3 -m http.server 8726`, then run `node tools/test-route.mjs http://127.0.0.1:8726/`. Requires Node 22+ and a Chrome DevTools endpoint at `http://localhost:29229` (override via `CDP_URL`).
