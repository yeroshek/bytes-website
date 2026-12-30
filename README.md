# Bytes website

The website for [Bytes](https://github.com/yeroshek/bytes), and the feature videos on it.

## Site

`site/` is the page, in Astro: `cd site && npm install && npm run dev`; `npm run build` writes
`site/dist/`. Its colours are the Bytes theme's own, in `src/styles/global.css`; `src/themes.json` holds the
few app themes the page offers. The download buttons link to
`PUBLIC_MAC_URL` and `PUBLIC_APP_STORE_URL`, set when building; without one its button says it isn't ready.

It lives at https://bytesnotes.com, a static Website on Railway with `site` as its root directory: a push to
`main` puts it live.

## The app on the page

The Mac and iPhone on the page are HTML, not recordings, so they are sharp at any size and take the page's
theme. `videos/scenes.mjs` says what happens in each scene. `node videos/notes.mjs` plays the notes in Bytes'
own editor, headless, and keeps the lines it drew and the styles they use in `site/src/scenes/`; none of the
editor's code comes with them. In the same folder `draw.ts` draws the window, its tabs and palettes,
`player.ts` plays them, and `<Scene name="…" />` puts one on the page.

`node videos/film.mjs <scene> out.mp4` films a scene of the built page, `out.png --at 3` takes a still, and with `--card` the picture a
shared link shows (`site/public/card.jpg`). All of
it runs on Linux; there text is set in the machine's font, not SF Pro.
