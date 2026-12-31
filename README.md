# Sthira Lifts

One-page demo website for a Bengaluru lift installer.

## Run

Open `index.html` in a browser, or serve the folder with a local server:

```
python3 -m http.server 3000
```

Then open `http://localhost:3000`.

Three.js is stored in `vendor/three.module.min.js`, so the 3D scenes work offline.
The fonts load from Fontshare and Google Fonts.

## Files

- `index.html` - page markup and the door-reveal loader
- `styles.css` - layout, theme, loader, motion, and phone styles
- `app.js` - loader timing, floor buttons, scroll spy, form status, hero counter
- `hero3d.js` - hero 3D lift scene (Three.js)
- `lift3d.js` - left shaft 3D lift scene (Three.js)
- `assets/` - photos (WebP)
- `vendor/` - Three.js r170
- `full-code.txt` - all readable source code in one file
