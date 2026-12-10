# Nurlan Jabbarli — 3D Voxel Portfolio

An interactive, scroll-driven portfolio with a Minecraft-style 3D parkour world, plus a clean "normal" mode for a classic layout.

**Live site:** https://nurlancabbarli09.github.io/

**Minecraft mode**

![Portfolio preview](images/preview.png)

**Normal mode**

![Portfolio preview](images/preview2.png)

## Features

- 3D voxel world built with Three.js. Scrolling guides the player across six parkour islands.
- Two modes: Minecraft mode and a normal, clean layout, switched with the MC MODE toggle.
- Sections for About, Projects, Skills, Interests, Activities, and Contact.
- Project video thumbnails, a detailed 2nd-floor project view, and a circular photo carousel.
- Animated staggered menu, achievement toasts, and keyboard shortcuts (keys 1–6 jump between islands).
- Responsive layout for desktop and mobile.

## Tech stack

- HTML, CSS, JavaScript (no build step)
- Three.js (r128) for the 3D world
- GSAP and ScrollTrigger for animation
- Google Fonts (Space Grotesk, Plus Jakarta Sans, JetBrains Mono, Press Start 2P)

## Project structure

- `index.html` — page structure
- `css/` — `styles.css`, `circular-carousel.css`
- `js/` — `main.js`, `world.js`, `player.js`, `textures.js`, `circular-carousel.js`, `staggered-menu.js`, `normal-mode-animation.js`, `gradual-blur.js`, `shape-waves.js`
- `images/` — profile photo and project images

## Run locally

1. Clone the repo: `git clone https://github.com/nurlancabbarli09/nurlancabbarli09.github.io.git`
2. Open the folder in VS Code and start it with the Live Server extension, or run `py -m http.server 8000` and open http://localhost:8000.

## About me

IT student at ADA University, ICPC semifinalist, and 2× RFO medalist.

- GitHub: https://github.com/nurlancabbarli09
- LinkedIn: https://www.linkedin.com/in/nurlan-c-b99325455/