<div align="center">

# Sthira Lifts

**A one-page demo website for a Bengaluru lift installer — where the building is the navigation.**

[![Live site](https://img.shields.io/badge/live-sthira--lifts.vercel.app-f0b135?style=flat-square&labelColor=111c26)](https://sthira-lifts.vercel.app)
![Three.js](https://img.shields.io/badge/Three.js-r170-0a3859?style=flat-square)
![No build step](https://img.shields.io/badge/build-none%20needed-b5bfc6?style=flat-square)
![HTML CSS JS](https://img.shields.io/badge/HTML%20%C2%B7%20CSS%20%C2%B7%20JS-vanilla-e9f0f3?style=flat-square)

[**View the live site →**](https://sthira-lifts.vercel.app)

</div>

![Sthira Lifts homepage — 3D lift shaft on the left, headline in the middle, open lift cabin on the right](docs/hero-desktop.webp)

## The idea

Instead of a menu, the site is a four-storey building. Each floor is a section, each floor button in the lift panel takes you there, and the lift itself travels between them.

| Floor | Section | What is there |
| :---: | --- | --- |
| **4** | Home | Headline, two calls to action and the 3D lift cabin |
| **3** | New lifts | The four-step install process, from shaft survey to handover |
| **2** | Maintenance | The monthly visit checklist, next to a technician on top of a car |
| **1** | Breakdowns | The emergency number and three things to do if someone is stuck |
| **G** | Book an inspection | A short form to request a site visit |

Pick floor **3** and the shaft car rides down to meet you, the button lights up, and the readout follows.

![Floor 3 — the shaft car at the third floor with the 3 button lit and the New lifts section on the right](docs/services.webp)

## Highlights

- **Two real-time 3D scenes, drawn with Three.js**
  - The hero lift opens in front of you: brushed-steel doors slide apart to reveal a warm cabin with a fluted walnut feature wall in brass, stone flanks, a terrazzo floor with a brass inlay, steel handrails and a fully drawn car operating panel.
  - The left shaft is a full lift system — car, guide rails, counterweight, pulley and landing doors — that rides up and down as you move between floors.
  - Every texture (wood grain, stone, terrazzo, brushed steel, the COP display) is generated procedurally on canvas, so there are no 3D model files or texture downloads. Three.js is vendored locally.
- **A door-reveal loader**
  - A full-screen navy overlay with the wordmark and an amber loading bar waits for both 3D scenes and the web fonts, then splits into two lift doors that slide apart.
  - The reveal is choreographed: the hero doors open, the shaft car rides from floor 3 up to 4, the headline rises in and the level counter ticks from 07 down to 04.
- **Floor-synced navigation**
  - Floor buttons, scroll-spy highlighting and the shaft animation stay in step; the readout always shows the floor you are on. On phones the shaft becomes a sticky bottom bar with the same buttons.
- **Designed to be usable**
  - Semantic headings and landmarks, labelled buttons, visible focus rings, a skip of motion for people who prefer reduced motion (`prefers-reduced-motion`), and a `<noscript>` fallback that hides the loader.
  - Text content and photography still work if WebGL is unavailable — only the 3D scenes bow out.
- **Zero build step**
  - Plain HTML, CSS and ES modules. No bundler, no framework, no `node_modules`.

## Screenshots

| Phone — home | Phone — the cabin | Hero cabin close-up |
| :---: | :---: | :---: |
| <img src="docs/hero-mobile.webp" width="230" alt="Mobile homepage with headline, buttons, 3D lift and bottom floor bar"> | <img src="docs/mobile-cabin.webp" width="230" alt="Mobile view of the open lift cabin with floor buttons below"> | <img src="docs/cabin.webp" width="270" alt="Close view of the lift interior: fluted walnut wall, operating panel, terrazzo floor and entry mat"> |
| The 3D shaft turns into a sticky floor bar. | The same 3D cabin, framed for small screens. | Brushed-steel portal, warm cabin, brass-framed walnut. |

## Run locally

The site is static, so any file server works. For example:

```bash
# Python 3
python -m http.server 3000 --bind 127.0.0.1

# or Node
npx serve .
```

Then open **http://localhost:3000**.

> Open it through a server rather than double-clicking `index.html` — ES modules and the local Three.js import need `http(s)`.

The fonts (Technor from Fontshare, Public Sans from Google Fonts) load from the network. Everything else, including Three.js, is served from this repository, so the 3D scenes work offline.

## Project structure

```text
sthira-lifts/
├── index.html            # Markup, loader, floors, floor panel, form
├── styles.css            # Design tokens, layout, loader, motion, phone styles
├── app.js                # Loader timing, floor buttons, scroll-spy, hero counter, form status
├── hero3d.js             # Hero 3D scene — exterior portal, doors and lift cabin
├── lift3d.js             # Left shaft 3D scene — car, rails, counterweight, pulley
├── assets/               # WebP photography used in the lower floors
├── docs/                 # Screenshots used in this README
├── vendor/
│   └── three.module.min.js   # Three.js r170 (MIT), vendored
├── full-code.txt         # All readable source in one file
└── README.md
```

## How it fits together

- **Loader** — `html.is-loading` shows the overlay. `app.js` waits for `document.fonts.ready` plus a `sthira:ready` event from both 3D modules (with a minimum display time and a 6.5 s failsafe). It then removes `is-loading`, adds `is-revealed` and dispatches `sthira:reveal`.
- **Scenes** — `hero3d.js` and `lift3d.js` each render once, signal ready, and hold their opening animation until `sthira:reveal` fires. The hero doors open; the shaft car starts below floor 4 and rides up to meet you.
- **Navigation** — floor buttons dispatch `sthira:floor`; scrolling past a section updates the pressed button and readout. The same event moves the shaft car.
- **Cache busting** — styles and scripts are linked with a `?v=10` query string. Bump it in `index.html` whenever you change `styles.css`, `app.js`, `hero3d.js` or `lift3d.js`.

## Design tokens

| Token | Colour | Used for |
| --- | --- | --- |
| Shaft navy | `#0a3859` | Shaft background, loader doors, hero panel |
| Amber lamp | `#f0b135` | Active floor, buttons, lighting accents |
| Paper | `#e9f0f3` | Page background, light text on navy |
| Steel rule | `#b5bfc6` | Hairlines, borders, brushed steel |
| Ink | `#111c26` | Body text, dark surfaces |

Type: **Technor** (display) and **Public Sans** (text). CSS colour tokens live in `:root` in `styles.css`.

## Deployment

The repository is connected to **Vercel** and deploys automatically from `main` — no build command, just the static files at the repository root.

**Live:** https://sthira-lifts.vercel.app

After pushing to `main`, the deploy takes a minute or two. A hard refresh (`Ctrl+F5`) picks up new cache-busted assets.

## Notes

- This is a demo. Names, prices, copy and the phone number (`080 0000 0000`) are placeholders.
- The inspection form validates in the browser and then shows a message — **it does not send or store anything**. Wiring it to a form service or an API route is the natural next step if this becomes a real site.
- The lift shaft is hidden on narrow screens (where the sticky floor bar takes over) and the 3D scenes respect reduced-motion preferences.
- Website demo by [BLACKMAN](https://blackman.in).

## Credits

- [Three.js](https://threejs.org/) r170 (MIT) — vendored in `vendor/`
- [Technor](https://www.fontshare.com/fonts/technor) via Fontshare
- [Public Sans](https://fonts.google.com/specimen/Public+Sans) via Google Fonts
