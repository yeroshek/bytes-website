# Bytes website

The website for [Bytes](https://github.com/yeroshek/bytes), and the feature videos it shows.

## Site

`site/` is the page, in Astro: `cd site && npm install && npm run dev`; `npm run build` writes
`site/dist/`. Its colours are the Bytes theme's own, in `src/styles/global.css`; `src/themes.json` holds the
few app themes the page offers. The waitlist form posts `email` to `PUBLIC_WAITLIST_URL`, set when
building; without it the form says the waitlist isn't open.

## The app on the page

The Mac and iPhone at the top are HTML, not a recording. `node videos/notes.mjs` plays a scene in Bytes' own
editor, headless, and keeps the lines it drew and the styles they use in `site/src/scene/`; none of the
editor's code comes with them. `Pair.astro` draws the toolbar and the phone round them.
`node videos/film.mjs out.mp4` films the built page frame by frame, `out.png --at 3` takes a still. All of it
runs on Linux; there text is set in the machine's font, not SF Pro.

## Presentation vault

`vault/` holds the notes every video is recorded over. File names and text may use `{today}` and
`{yesterday}` (`2026-11-01`) and `{today:title}` (`Sun, 1 Nov 2026`); a run copies the vault to a
temporary folder with them filled in, so the dates are always current. Edit notes here, never in
the copy.

## Scenes

`scenes/<feature>.yaml` describes one video: the window (size, theme, sidebar, tabs and layout),
the steps (`wait`, `click`, `move`, `key`, aimed at elements by their text, not by pixels) and the
camera.

## Videos

`videos/bytes-video` runs a scene against Bytes Dev, a Debug build of Bytes, never the installed
Bytes.app. It sets the window up through the Accessibility tree (menu items by title, sidebar rows by
name), aims steps at elements by their text, and stops if anything but Bytes Dev comes to the front.

```
videos/bytes-video capture scenes/rollover.yaml   # writes the window block from Bytes Dev as you arranged it
videos/bytes-video watch   scenes/rollover.yaml   # on every save: fresh vault, set up, replay; ctrl-C stops
videos/bytes-video record  scenes/rollover.yaml   # set up, record, polish a preview; --full for full quality
videos/bytes-video setup   scenes/rollover.yaml   # only set the window up
videos/bytes-video check   scenes/rollover.yaml   # where each step aims in the Bytes Dev open now; no input
```

To set a scene up by hand: `setup` it (or launch Bytes Dev on `.build/vault`), arrange the
window, then `capture`. Capture reads the tabs from the panes on screen, so show them side by side.
`record` writes `raw/<scene>.mov`, `raw/<scene>.json` and `raw/<scene>-preview.mp4` (`<scene>.mp4`
with `--full`). Leave the Mac alone while `watch` replays or `record` runs.

Once, and again whenever Bytes changes: `videos/bytes-video build` builds Bytes Dev from your Bytes
checkout next to this repo (`../Bytes`, or `BYTES_CHECKOUT=…`), on whatever branch it is on, and sets
up the polish's Python (numpy, Pillow). Everything it makes, the app, the vault copy and the runner,
goes in `.build/`. The app that runs the script needs Accessibility and Screen Recording, and ffmpeg
must be installed (`brew install ffmpeg`).

Abort at any time: `pkill -f "Bytes Dev"; pkill -x screencapture`.

## Polish

`videos/polish.py raw.mov raw.json out.mp4` turns a raw recording and its events log into a
1920×1080, 60 fps clip: each window cut out with rounded corners on a ground from the Bytes theme,
with a soft shadow. The camera zooms only around the cursor while something happens (clicks, keys
and the moves right after), follows it there, and moves on springs. Needs `ffmpeg`, numpy and
Pillow. Trim long still endings from the raw recording first (`ffmpeg -i raw.mov -t 8.5 -c copy`).
