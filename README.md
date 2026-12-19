# Rusty — The Pirate Cannonball

A Dizzy-inspired flip-screen adventure in a single HTML file. Open `index.html` (or host on GitHub Pages for iPad/iPhone).

- Arrows / A D: walk · Space / Up: jump (hold a direction to somersault) · E / Enter: pick up, use, drop, talk · M: mute
- Touch buttons appear on phones and tablets.

Build: `python3 tools/build.py` inlines `art/*.png` and `src/game.js` into `index.html`.
Sprites are cut from the reference sheets with `tools/make_sprites.py`.
