# Poster Agent intro

About 71 s, 16:9 and 9:16: from today's news to three posters. 11 scenes at 125 bpm.

```sh
# each run needs an account that never signed in (a first visit); app and API of a local dev server
node capture.mjs desk  <email-1> http://localhost:5180 http://localhost:8092
node capture.mjs phone <email-2> http://localhost:5180 http://localhost:8092
```

- **Music** (not in git): track 642495 by starostin from [Pixabay](https://pixabay.com/), saved as `music/starostin-background-music-642495.mp3`.
- A rough cut uses a server with canned AI answers (no AI money); the final uses real AI (about $0.55 a shape).
- Commercial news sources are switched off in the capture (`OFF` in `capture.mjs`): a public video must not show their headlines.
- `ONLY=top node capture.mjs phone <email-2> ...` takes one more still of the finished poster, with no AI call.
- The app is named "Broker Agent" on screen; the capture swaps the name to "Poster Agent" in the browser only.
- The music is joined so its second lift lands on the poster scene (`music` in `scenes.mjs`).
