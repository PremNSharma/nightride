# Nightshift

Created by [Prem Narayan Sharma](https://github.com/PremNSharma).

[**Play Nightshift**](https://premnsharma.github.io/nightride/)

![A graphite sports coupe on a rain-slick expressway under a red neon sun](overlook.webp)

Nightshift is an endless arcade racer. Traffic gets denser as you pick up speed. Each collision costs one of your three shields. Collect three cyan bolts to charge a four-second boost that lets you pass through traffic safely.

## Controls

| Action | Keyboard | Touch |
| --- | --- | --- |
| Start | Enter | Start run |
| Steer | A and D or the left and right arrow keys | Swipe or tap a steering button |
| Boost | Space or Shift | Tap Boost or swipe up |
| Pause | Esc or P | Pause button |
| Toggle audio | M | Speaker button |
| Full screen | F | Full-screen button where supported |

The settings menu has separate music and effects levels and a reduced motion option. Your browser stores your best distance and settings locally.

## Run locally

Open `index.html` in a modern browser. To serve the game locally with Python, run `python -m http.server 8000` in the project folder and visit [localhost](http://localhost:8000/).

## Project files

- `game.js` handles lane changes, traffic, collisions, scoring and menus.
- `road.js` draws the highway, cars, lighting and weather on a canvas.
- `audio.js` synthesizes the soundtrack and effects with Web Audio.
- `index.html` and `style.css` provide the menus and responsive layout.
- `fonts/` contains the bundled fonts and their license notices.

All game assets use relative paths. GitHub Pages can serve the files directly from the root of the main branch.
