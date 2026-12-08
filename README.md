# John Joshua Manlangit — Portfolio

**Live:** https://dnggr.github.io/ManlangitJohnJoshua.github.io/

Personal portfolio of a 4th-year BSIT student at Colegio de San Gabriel Arcangel, focused on networking, full-stack web, and in-browser machine learning.

## Design

A mix of three styles: **Swiss** grid typography, **cyberpunk** neon (glitch text, scanlines, HUD cursor), and **glassmorphism** cards.

- An animated network-topology background on a canvas, with nodes that link to your cursor and "packets" that travel between them
- An intro "cursor crew": three tagged cursors drag selection frames over the hero as it builds, and one types the tagline. Press Esc to skip it. It plays once per session.
- A custom HUD cursor with labels, click ripples and an RGB-split trail
- 3D tilt with glare on the cards, magnetic buttons, project filters and scroll reveals
- Respects `prefers-reduced-motion`. The custom cursor is off on touch devices.

## Stack

Plain HTML, CSS and vanilla JavaScript. There is no build step and nothing to install.

```
index.html
assets/css/style.css
assets/js/bg.js       network background
assets/js/main.js     nav, reveal, counters, filters, tilt, magnetic
assets/js/cursor.js   custom cursor + intro cursor crew
```

## Run locally

```bash
python3 -m http.server 8000
# open http://localhost:8000
```
