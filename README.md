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
| Choose music | R | Music button |
| Full screen | F | Full-screen button where supported |

The settings menu has separate music and effects levels and a reduced motion option. Your browser stores your best distance and settings locally.

## Music

Open **Music** in the bottom right of the title screen or tap the music note during a run. Opening the selector pauses the race.

- **YouTube** has 15 songs by Sidhu Moose Wala, Karan Aujla, Imran Khan, Amrinder Gill and Dhanda Nyoliwala. Choose an artist before selecting a song to queue just their three tracks. Choose **All artists** to queue all 15.
- **Originals** has three built-in synth tracks. They work offline.
- **My files** plays audio directly from your device. You can select several files at once. The game never uploads them and the selection clears when you reload.

YouTube loads only after you select a song. Its player stays visible beside or above the game. Tap its play button if playback does not start. Availability depends on your connection, region and the uploader's settings. If a video cannot play in the game, use **Open on YouTube** or select your own copy under **My files**. This repository contains no recordings of the featured songs.

## Run locally

Open `index.html` in a modern browser. To serve the game locally with Python, run `python -m http.server 8000` in the project folder and visit [localhost](http://localhost:8000/).

## Project files

- `game.js` handles lane changes, traffic, collisions, scoring and menus.
- `road.js` draws the highway, cars, lighting and weather on a canvas.
- `audio.js` synthesizes the soundtrack and effects with Web Audio.
- `music.js` manages the playlist, YouTube player and local audio.
- `index.html` and `style.css` provide the menus and responsive layout.
- `fonts/` contains the bundled fonts and their license notices.

All game assets use relative paths. GitHub Pages can serve the files directly from the root of the main branch.
