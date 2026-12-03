# video-pipeline

Makes a product video from an app's **real screens**, cut to the beat of a music track, in 16:9 and 9:16.
A script takes the screens; the engine adds the camera, a cursor, waits, sparkles, captions and sound; [hyperframes](https://github.com/heygen-com/hyperframes) renders the MP4.

```
engine/                 knows no app
  capture-kit.mjs       a browser in the film's shape; stills that record where each named element sits
  kit.mjs               scene helpers (still, slide, cam, cursor, click, wait, sparkle, glow, wand), captions, sound, layers
  build.mjs             the build command
  beats.py              tempo and beat grid of a music track
  project/              hyperframes project files, copied into each build
films/<name>/           one film: everything about one app is here
  capture.mjs           signs in and walks the app; names each still and its buttons
  scenes.mjs            the scenes, in beats; reads button places from the capture
  captions.json         every caption; times are beats, local to the scene
  film.json             brand colour, ink colour, caption icon colours
  beats.json            made by beats.py
  icons/  music/
  raw/  out/  renders/  made by the commands below; not in git
```

## Needs

Node 20+, Python 3 with NumPy and FFmpeg (for `beats.py`), `npm install` and `npx playwright install chromium` here once, and the hyperframes CLI. With the Claude Code plugin (`claude plugin install hyperframes@hyperframes`):

```sh
HF=$HOME/.claude/plugins/cache/hyperframes/hyperframes/0.10.9/skills/hyperframes/scripts/plugin-cli.mjs
export SFX=$HOME/.claude/plugins/cache/hyperframes/hyperframes/0.10.9/skills/media-use/audio/assets/sfx   # the sound effects
```

## Make a film again (the app changed)

All commands run in the film's folder.

```sh
cd films/<name>
node capture.mjs desk  <args of this film>        # screens -> raw/desk
node capture.mjs phone <args of this film>        # screens -> raw/phone
node ../../engine/build.mjs desk  && (cd out/desk  && node $HF lint && node $HF render -o ../../renders/16x9.mp4 --video-frame-format png)
node ../../engine/build.mjs phone && (cd out/phone && node $HF lint && node $HF render -o ../../renders/9x16.mp4 --video-frame-format png)
```

A changed page can move or rename a button: `capture.mjs` then stops at that step; fix its selector there. `scenes.mjs` reads positions from `raw/<shape>/shots.json`, so a moved button needs no change in it.

## A new film (another app)

1. Copy a film folder. Put the music in `music/` and run `python3 ../../engine/beats.py music/<track>.mp3`; look at `raw/waveform.html` to check the bar lines.
2. Write `capture.mjs`: `open(shape)` from `engine/capture-kit.mjs` gives `page` (Playwright) and `shot(name, { box: locator })`. Sign-in and every step are the app's own.
3. Write `scenes.mjs`: `add(id, beats, (S) => { ... })` per scene, with the helpers of `engine/kit.mjs`. Export `music` to join parts of the track; without it the track plays straight through.
4. Write `captions.json` and `film.json`.

## Layers for a video editor

`LAYER=picture|captions|music|sfx node ../../engine/build.mjs <shape>` writes the film with that layer alone. Render `captions` with `--format mov` (transparent). Build again without `LAYER` for the whole film.

## Rules the engine keeps

- No wait on screen is the app's real speed: `S.wait` draws its own bar and refuses more than 2 s.
- A click's sound comes one frame after the press; every scene length is a whole number of beats.
- A missing still or button stops the build with its name.

## Credits

Icons: [Lucide](https://lucide.dev) (ISC) and [Simple Icons](https://simpleicons.org) (CC0); brand marks belong to their owners. Sound effects: the hyperframes bundled set (`assets/sfx/CREDITS.md` in each build). Music is not in this repository.
