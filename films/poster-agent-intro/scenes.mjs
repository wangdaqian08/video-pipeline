// The Poster Agent intro: its 11 scenes. Lengths are beats; every move lands on a beat. Shot and box names come from capture.mjs.
import { readFileSync } from 'node:fs'
import { add, box, union, off, img, shots, desk, C, B, BAR, BRAND, INK, SPARK, r } from '../../engine/kit.mjs'

// 1. Hook: the feed scrolls alone for two beats, so the viewer is ready; then the words.
add('s01', 11, (S) => {
  S.noWindow = true
  const w = desk ? 620 : 700, x = (C.W - w) / 2, top = desk ? 560 : 900, h = 150, gap = 26
  S.css = `.feed{position:absolute;left:${x}px;top:${top}px;width:${w}px;height:${C.H - top}px;overflow:hidden;-webkit-mask-image:linear-gradient(#0000,#000 22%);mask-image:linear-gradient(#0000,#000 22%)}
.fc{position:absolute;left:0;width:${w}px;height:${h}px;border-radius:24px;background:#fff;box-shadow:0 8px 24px rgba(12,17,29,.08)}
.fc i{position:absolute;left:28px;top:28px;width:56px;height:56px;border-radius:50%;background:#e4e7ec}
.fc b{position:absolute;left:108px;top:34px;width:44%;height:16px;border-radius:8px;background:#d0d5dd}
.fc u{position:absolute;left:108px;top:66px;width:66%;height:14px;border-radius:7px;background:#e4e7ec}
.fc s{position:absolute;left:108px;top:96px;width:52%;height:14px;border-radius:7px;background:#e4e7ec}
.fc--you{background:#0000;box-shadow:none;border:5px dashed ${BRAND}}
.fc--you em{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;font:700 ${desk ? 40 : 46}px Outfit,sans-serif;color:${BRAND};font-style:normal}`
  const cards = Array.from({ length: 15 }, (_, i) => `<div class="fc${i === 10 ? ' fc--you' : ''}" style="top:${i * (h + gap)}px">${i === 10 ? '<em id="s01-you">You?</em>' : '<i></i><b></b><u></u><s></s>'}</div>`).join('')
  S.overlay(`<div class="feed" data-layout-ignore><div id="s01-col">${cards}</div></div>`)
  const stepY = h + gap
  for (let i = 0; i < 10; i++) S.js(`tl.to("#s01-col",{y:${-(i + 1) * stepY * 0.86},duration:${r(B * 0.7)},ease:"power2.inOut"},${r(i * B + 0.05)});`)
  S.js(`tl.fromTo("#s01-you",{scale:0.6,opacity:0},{scale:1,opacity:1,duration:0.3,ease:"back.out(3)"},${r(8 * B)});tl.to("#s01-you",{scale:1.12,duration:0.12,yoyo:true,repeat:1},${r(9 * B)});`)
  S.sound(6 * B - 0.1, 'whoosh-short', 0.3)
})

// 2. Meet Poster Agent: the mark, then the real News page rises in.
add('s02', 12, (S) => {
  const m = desk ? 150 : 180
  S.css = `.mark{position:absolute;left:${C.W / 2 - m / 2}px;top:${desk ? 70 : 330}px;width:${m}px;height:${m}px;border-radius:${m * 0.26}px;background:${BRAND};display:flex;align-items:center;justify-content:center;box-shadow:0 20px 50px rgba(70,95,255,.4);opacity:0}
.mark svg{width:58%;height:58%;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}`
  S.overlay(`<div id="s02-mark" class="mark"><svg viewBox="0 0 24 24"><path d="${SPARK}"/></svg></div>`)
  S.js(`tl.fromTo("#s02-mark",{opacity:0,scale:0.2,rotation:-90},{opacity:1,scale:1,rotation:0,duration:0.45,ease:"back.out(2.2)"},0.02);tl.to("#s02-mark",{scale:1.06,duration:${r(2 * B)},yoyo:true,repeat:1,ease:"sine.inOut"},${r(B)});tl.to("#s02-mark",{opacity:0,scale:0.5,y:-80,duration:0.3,ease:"power2.in"},${r(6 * B - 0.35)});`)
  S.sparkle(0.3, { x: C.W / 2, y: (desk ? 70 : 330) + m / 2 }, { vol: 0.35 })
  S.still('04-stories', 0)
  S.js(`tl.fromTo("#s02-win",{y:${C.H},opacity:1},{y:0,duration:0.6,ease:"power3.out"},${r(6 * B - 0.18)});`)
  S.sound(6 * B - 0.2, 'whoosh', 0.32)
  S.drift(6 * B + 0.5, 6 * B - 0.5, 1.03)
})

// 3. Schedule a task; the stories arrive (the wait is the video's own bar).
add('s03', 8, (S) => {
  S.still('02-sources', 0)
  const time = box('02-sources', 'time')
  S.cam(0.08, time, { dur: 0.55, dx: desk ? 120 : 0 })
  S.cursorAt(off); const p = S.point(time, { dx: desk ? 60 : 80 }); S.move(0.35, p, 0.5)
  S.click(2 * B, p); S.still('03-time-set', 2 * B)
  S.cam(4 * B - 0.25, null, { dur: 0.5 }); S.hideCursor(4 * B - 0.2)
  S.still('01-empty', 4 * B + 0.1, { fade: 0.2 })
  S.wait(4 * B + 0.35, 7 * B - (4 * B + 0.35))
  S.still('04-stories', 7 * B, { fade: 0.15 })
})

// 4. The stories, already sorted (held longer); four Keep taps, one per beat; then the Kept list, held.
add('s04', 15, (S) => {
  S.still('04-stories', 0)
  const card = box('04-stories', 'card1')
  S.cam(0.05, card, { dur: 0.6, zoom: desk ? 1.5 : 2.2 })
  S.drift(0.7, 3.4 * B, 1.04)
  S.cursorAt(off)
  const keep = box('05-pre-1', 'keep')
  S.slide('05-pre-1', 5 * B + 0.05, 0.3)
  S.cam(5 * B, keep, { dur: 0.4, zoom: desk ? 1.5 : 2.2, dx: desk ? 420 : 110, dy: desk ? -70 : -120 })
  const p = S.point(keep); S.move(5 * B + 0.05, p, 0.38)
  for (let i = 1; i <= 4; i++) {
    const t = (5 + i) * B
    S.click(t, p); S.sparkle(t, p, { count: 5, size: desk ? 30 : 40, dist: desk ? 90 : 120, sound: false })
    if (i < 4) { S.still(`05-keep-${i}`, t); S.slide(`05-pre-${i + 1}`, t + 0.14, 0.28) }
  }
  S.still('05-keep-4', 9 * B + 0.14, { fade: 0.18 }); S.hideCursor(9 * B + 0.1)
  const kept = desk ? box('05-keep-4', 'kept') : { x: 16, y: 772, width: 358, height: 60 }
  S.cam(9 * B + 0.12, kept, { dur: 0.45, zoom: desk ? 1.7 : 2.3, dy: desk ? 0 : -150 })
  S.glow(10 * B - 0.1, kept, 5 * B)
  S.sound(10 * B, 'pop', 0.4)
  S.drift(10 * B + 0.2, desk ? 4.6 * B : 2.8 * B, 1.04)
  if (!desk) { // the phone's own "See kept" button takes the viewer on: one tap, the page scrolls away, next scene
    const q = S.point({ x: 235, y: 787, width: 103, height: 35 }), see = { x: C.cx + (q.x - C.cx) * 1.04, y: C.cy + (q.y - C.cy) * 1.04 }
    S.move(13 * B + 0.05, see, 0.38); S.click(14 * B, see)
    S.js(`tl.to("#s04-win .still,#s04-win .glow",{y:${-C.wh},duration:0.3,ease:"power2.in"},${r(14 * B + 0.12)});`) // every screen in the pile goes, or an older one shows
  }
})

// 5. Where it goes: three platforms, one click each; then the post, with a line from each kept story to its point.
add('s05', 19, (S) => {
  S.still('06-open', 0)
  const ids = ['xiaohongshu', 'wechat', 'whatsapp']
  const row = union(...ids.map((id) => box('06-open', id)))
  S.cam(0, row, { dur: 0, zoom: desk ? 1.45 : 2.3, dy: desk ? 110 : 150 })
  S.drift(0, 6.5 * B, 1.03)
  S.cursorAt(off)
  ids.forEach((id, i) => {
    const t = (2 + 2 * i) * B, p = S.point(box('06-open', id))
    S.move(t - 0.42, p, 0.38); S.click(t, p); S.still(`06-pick-${id}`, t)
  })
  const goShot = shots['06-go'] ? '06-go' : '06-pick-whatsapp', go = box(goShot, 'go')
  if (goShot === '06-go') S.slide('06-go', 6 * B + 0.2, 0.3)
  S.cam(7 * B, go, { dur: 0.4, zoom: desk ? 1.3 : 2.1, dy: desk ? -120 : -150 })
  const p = S.point(go); S.move(7 * B + 0.05, p, 0.38)
  S.click(8 * B, p); S.hideCursor(8 * B + 0.25)
  S.wait(8 * B + 0.12, 11 * B - (8 * B + 0.12))
  // The post arrives with the Kept list beside it (desktop); each kept story flies to the point it became, like a magic wand's trail.
  const view = desk ? { x: 377, y: 150, width: 1488, height: 520 } : union(box('07-words', 'point1'), box('07-words', 'point2'))
  S.cam(11 * B - 0.2, view, { dur: 0.5, zoom: desk ? 1.22 : 2.0, dy: desk ? 0 : 60 })
  S.still('07-words', 11 * B, { wipe: 'down', dur: 0.8 })
  for (let i = 1; i <= 4; i++) {
    const t = (12 + i) * B, pt = box('07-words', `point${i}`)
    if (desk) {
      const k = box('07-words', `kept${i}`)
      const hit = S.point(pt, { dx: pt.width / 2 - 4 })
      S.wand(t - 0.42, S.point(k, { dx: -k.width / 2 - 6 }), hit, 0.42)
      S.sparkle(t, hit, { count: 6, size: 30, dist: 80, sound: false })
    }
    if (desk || pt.y + pt.height < C.vh) { S.glow(t, pt, (19 - 12 - i) * B - 0.1, { pad: 3 }); S.sound(t, 'pop', 0.38) } // no sound for a point the phone does not show
  }
})

// 6. Change a line: four tones, each held; or your own words; the changed point is shown first, then "Use this".
const HOLD = desk ? 0 : 2 // phone: two more beats on the changed line before "Use this"
add('s06', 24 + HOLD, (S) => {
  S.still('07-words', 0)
  const pencil = box('07-words', 'pencil'), edit = box('08-edit', 'edit')
  const z = desk ? 1.45 : 2.0
  S.cam(0.05, pencil, { dur: 0.5, zoom: z })
  S.cursorAt(off); let p = S.point({ x: pencil.x + pencil.width - 26, y: pencil.y + 8, width: 20, height: 20 }); S.move(0.3, p, 0.5)
  S.click(2 * B, p); S.still('08-edit', 2 * B)
  S.cam(2 * B + 0.05, edit, { dur: 0.5, zoom: z, dy: desk ? 20 : 60 })
  ;['Shorter', 'Longer', 'Warmer', 'More-formal'].forEach((c, i) => {
    const t = (5 + 2 * i) * B
    p = S.point(box(`08-chip-${c}`, 'chip')); S.move(t - 0.45, p, 0.4); S.click(t, p); S.still(`08-chip-${c}`, t)
  })
  const note = box('09-note', 'note'), polish = box('09-note', 'polish'), use = box('10-polished', 'use'), text = box('10-polished', 'text')
  p = S.point(note, { dx: -note.width / 2 + 40 }); S.move(12.2 * B, p, 0.32); S.click(13 * B, p)
  S.still('09-note', 13 * B)
  S.inWindow(`<div id="s06-type" style="position:absolute;left:${S.px(note.x + 10)}px;top:${S.px(note.y + 6)}px;width:${S.px(note.width - 20)}px;height:${S.px(note.height - 12)}px;background:#fff;opacity:0;transform-origin:100% 50%"></div>`)
  S.js(`tl.set("#s06-type",{opacity:1,scaleX:1},${r(13 * B)});tl.to("#s06-type",{scaleX:${desk ? 0.7 : 0.45},duration:${r(2.4 * B)},ease:"steps(24)"},${r(13 * B + 0.08)});tl.set("#s06-type",{opacity:0},${r(15.6 * B)});`)
  S.sound(13 * B + 0.08, 'typing', 0.35)
  p = S.point(polish, { dx: -30 }); S.move(16.2 * B, p, 0.36); S.click(17 * B, p); S.hideCursor(17 * B + 0.25)
  S.wait(17 * B + 0.12, 20 * B - (17 * B + 0.12), { y: C.cy + (desk ? 120 : 200) })
  // First the changed point, with stars, held; only then "Use this".
  S.still('10-polished', 20 * B, { fade: 0.15 })
  S.cam(20 * B, text, { dur: 0.45, zoom: desk ? 1.7 : 2.2, dy: desk ? 40 : 90 })
  S.glow(20 * B + 0.2, text, (2 + HOLD) * B - 0.3)
  S.sparkle(20 * B + 0.35, S.point(text, { dx: text.width / 2 - 30, dy: -text.height / 2 }), { count: 8, size: desk ? 40 : 50, dist: desk ? 130 : 160, sound: false })
  const tU = (22 + HOLD) * B
  p = S.point(use); S.move(tU - 0.9 * B, p, 0.4); S.click(tU, p); S.still('10-used', tU); S.hideCursor(tU + 0.3)
  const changed = box('10-used', 'pencil')
  S.cam(tU + 0.05, changed, { dur: 0.45, zoom: desk ? 1.6 : 2.2 })
  S.glow(tU + 0.3, changed, 2 * B - 0.4)
})

// 7. Confirm the text: a bell, the button answers, then one move down to the style and Generate.
const stylePanel = () => { const g = box('12-gen-whatsapp', 'gen'); return desk ? { x: g.x - 370, y: g.y - 240, width: g.width + 370, height: 420 } : { x: 16, y: g.y - 330, width: 358, height: 460 } }
const styleZoom = desk ? 1.15 : 2.2
add('s07', 7, (S) => {
  S.still('11-confirm-whatsapp', 0)
  const confirm = box('11-confirm-whatsapp', 'confirm')
  S.cam(0.1, confirm, { dur: 0.55, zoom: desk ? 1.4 : 2.2, dy: desk ? -150 : -160 })
  S.cursorAt(off); const p = S.point(confirm); S.move(1.6 * B, p, 0.55)
  const t = 3 * B
  S.click(t, p, { sound: 'chime', vol: 0.6 })
  S.glow(t, confirm, B, { pad: 4 })
  S.sparkle(t, p, { count: 9, sound: false })
  S.hideCursor(t + 0.3)
  S.slide('12-gen-whatsapp', 4 * B, 0.6)
  S.cam(4 * B, stylePanel(), { dur: 0.6, zoom: styleZoom })
  S.move(6 * B - 0.1, S.point(box('12-gen-whatsapp', 'gen')), 0.45)
})

// 8. One tap, three posters, each where it will be seen; then Chinese becomes English with one click.
add('s08', 21, (S) => {
  S.still('12-gen-whatsapp', 0)
  S.cam(0, stylePanel(), { dur: 0, zoom: styleZoom })
  let p = S.point(box('12-gen-whatsapp', 'gen')); S.cursorAt(p); S.click(0.06, p); S.hideCursor(0.3)
  S.wait(0.16, 3 * B - 0.16)
  S.cam(3 * B - 0.2, null, { dur: 0.45 })
  S.still(!desk && shots['13-top'] ? '13-top' : '13-poster-whatsapp', 3 * B, { fade: 0.15 }) // phone: the poster from its top, so the AI cover shows
  const order = ['xiaohongshu', 'wechat', 'whatsapp'], langs = box('06-lang-before', 'langs'), choice = box('06-lang-before', 'choice')
  const pair = { x: langs.x - 10, y: langs.y - 40, width: (choice.x + choice.width) - langs.x + 30, height: langs.height + 60 } // the label and its two choices
  if (desk) {
    const ph = { x: 765, y: 118, w: 390, h: 844 }, k = 0.86, w = ph.w * k, h = ph.h * k, xs = [C.W / 2 - w * 1.5 - 70, C.W / 2 - w / 2, C.W / 2 + w / 2 + 70], y = 62
    S.css = `.ph{position:absolute;top:${y}px;width:${r(w)}px;height:${r(h)}px;border-radius:40px;overflow:hidden;box-shadow:0 30px 70px rgba(12,17,29,.3),0 0 0 9px ${INK};opacity:0;background:#fff}
.ph div{position:absolute;inset:0;background-size:${r(1920 * k)}px ${r(1080 * k)}px;background-position:${r(-ph.x * k)}px ${r(-ph.y * k)}px;opacity:0}`
    S.js(`tl.to("#s08-cam",{opacity:0.25,duration:0.3},${r(4 * B - 0.2)});`)
    order.forEach((id, i) => {
      S.overlay(`<div id="s08-ph${i}" class="ph" style="left:${r(xs[i])}px"><div id="s08-f${i}" style="background-image:url(${img(`14-feed-${id}`)})"></div><div id="s08-o${i}" style="background-image:url(${img(`15-opened-${id}`)})"></div>${id === 'wechat' ? `<div id="s08-en" style="background-image:url(${img('15-opened-wechat-en')})"></div>` : ''}</div>`)
      const t = (4 + i) * B, t2 = (8 + i) * B
      S.js(`tl.set("#s08-f${i}",{opacity:1},0);tl.fromTo("#s08-ph${i}",{opacity:0,y:160,scale:0.8,rotation:${[-6, 0, 6][i]}},{opacity:1,y:0,scale:1,rotation:0,duration:0.42,ease:"back.out(1.7)"},${r(t - 0.1)});tl.to("#s08-ph${i}",{scale:1.05,duration:0.12,yoyo:true,repeat:1,ease:"power1.inOut"},${r(t2 - 0.06)});tl.fromTo("#s08-o${i}",{opacity:0},{opacity:1,duration:0.15},${r(t2)});`)
      S.sound(t, 'pop', 0.45)
    })
    // The language: the two side phones leave, the WeChat phone moves left, and the app's own Language choice comes forward at the right.
    const tL = 13 * B
    S.js(`tl.to("#s08-ph0",{opacity:0,x:-200,duration:0.35,ease:"power2.in"},${r(tL)});tl.to("#s08-ph2",{opacity:0,x:200,duration:0.35,ease:"power2.in"},${r(tL)});tl.to("#s08-ph1",{x:${r(330 - xs[1])},duration:0.5,ease:"power3.inOut"},${r(tL)});`)
    S.still('06-lang-before', tL)
    S.cam(tL, pair, { dur: 0.5, zoom: 2.0, cx: 1300 })
    S.js(`tl.to("#s08-cam",{opacity:1,duration:0.4},${r(tL + 0.1)});`)
    p = S.point(choice); S.move(14 * B, p, 0.42); S.click(15 * B, p); S.still('06-lang-after', 15 * B)
    S.js(`tl.to("#s08-ph1",{scale:1.06,duration:0.12,yoyo:true,repeat:1,ease:"power1.inOut"},${r(16 * B - 0.06)});tl.fromTo("#s08-en",{opacity:0},{opacity:1,duration:0.18},${r(16 * B)});`)
    S.sparkle(16 * B, { x: 330 + w / 2, y: y + h / 2 }, { count: 9, dist: 300, vol: 0.4 })
    S.hideCursor(16 * B + 0.4)
  } else {
    order.forEach((id, i) => {
      const t = (4 + i) * B, t2 = (8 + i) * B
      S.still(`14-feed-${id}`, t); S.js(`tl.fromTo("#s08-win",{scale:0.94},{scale:1,duration:0.3,ease:"back.out(2.5)",immediateRender:false},${r(t)});`)
      S.sound(t, 'pop', 0.45)
    })
    S.still('15-opened-wechat', 8 * B); S.js(`tl.fromTo("#s08-win",{scale:0.96},{scale:1,duration:0.25,ease:"back.out(2.5)",immediateRender:false},${r(8 * B)});`) // one opening only, full screen: the WeChat poster in Chinese, before the language click
    S.still('06-lang-before', 13.3 * B, { fade: 0.2 })
    S.cam(13.3 * B, pair, { dur: 0.45, zoom: 2.4 })
    S.cursorAt(off); p = S.point(choice); S.move(14 * B, p, 0.42); S.click(15 * B, p); S.still('06-lang-after', 15 * B); S.hideCursor(15 * B + 0.4)
    S.cam(16 * B - 0.2, null, { dur: 0.4 })
    S.still('15-opened-wechat-en', 16 * B, { fade: 0.15 })
    S.sparkle(16 * B, { x: C.W / 2, y: C.cy }, { count: 9, dist: 320, vol: 0.4 })
  }
})

// 9. More for your industry is on the way (Cases and Lenders wear the tag).
add('s09', 6, (S) => {
  S.still('04-nav', 0)
  const cases = box('04-nav', 'cases'), lenders = box('04-nav', 'lenders')
  S.cam(0, union(cases, lenders), { dur: 0, zoom: desk ? 1.75 : 2.3, dx: desk ? 250 : 30 })
  S.drift(0, 6 * B, 1.05)
  S.css = `.soon{position:absolute;padding:${S.px(4)}px ${S.px(10)}px;border-radius:99px;background:${BRAND};color:#fff;font:600 ${S.px(desk ? 17 : 13)}px Outfit,sans-serif;white-space:nowrap;opacity:0}
.dim{position:absolute;background:#fff;opacity:0;border-radius:${S.px(10)}px}`
  ;[cases, lenders].forEach((b, i) => {
    S.inWindow(`<div class="dim" id="s09-d${i}" style="left:${S.px(b.x)}px;top:${S.px(b.y)}px;width:${S.px(b.width - (desk ? 150 : 118))}px;height:${S.px(b.height)}px"></div><div class="soon" id="s09-t${i}" style="left:${S.px(b.x + b.width - (desk ? 144 : 112))}px;top:${S.px(b.y + (desk ? 7 : 10))}px">Coming soon</div>`)
    const t = (1 + i) * B
    S.js(`tl.to("#s09-d${i}",{opacity:0.5,duration:0.2},${r(t - 0.1)});tl.fromTo("#s09-t${i}",{opacity:0,x:${S.px(40)},scale:0.7},{opacity:1,x:0,scale:1,duration:0.3,ease:"back.out(2.5)"},${r(t - 0.08)});`)
    S.sound(t, 'pop', 0.4)
  })
})

// 10. Made to fit your work: the screen, the background and a large tile change per industry; each new tile pushes the others up.
add('s10', 14, (S) => {
  const HOME = 'M3 11 12 3l9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z', HEART = 'M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z'
  const PLANE = readFileSync('icons/lucide-plane.svg', 'utf8').match(/<path\s+d="([^"]+)"/)[1]
  const inds = [
    { name: 'Home loans', still: '04-stories', mark: BRAND, tint: 'linear-gradient(160deg,#465fff,#7592ff)', icon: SPARK },
    { name: 'Immigration', still: 'dress-immigration', mark: 'linear-gradient(135deg,#002664 0 60%,#d7153a 60%)', tint: 'linear-gradient(135deg,#002664 0 66%,#d7153a 66%)', icon: PLANE },
    { name: 'Disability care', still: 'dress-ndis', mark: '#6b2976', tint: 'linear-gradient(160deg,#6b2976,#9b4fb0)', icon: HEART, iconColor: '#8dc63f', fill: true },
    { name: 'Real estate', still: 'dress-realestate', mark: '#d7153a', tint: 'linear-gradient(160deg,#d7153a,#f0647a)', icon: HOME },
  ]
  // The window sits at the left (above, on a phone); the tiles stack at the right (below).
  const z = desk ? 0.8 : 0.6
  S.camRaw(0, desk ? { z, x: 70 - C.wx * z, y: (C.H - 130 - C.wh * z) / 2 - C.wy * z } : { z, x: (C.W - C.ww * z) / 2 - C.wx * z, y: 70 - C.wy * z })
  const th = desk ? 150 : 132, gap = desk ? 26 : 20, tw = desk ? 540 : 760, tx = desk ? 1300 : (C.W - tw) / 2
  const base = desk ? (C.H - 130) / 2 + (4 * th + 3 * gap) / 2 - th : 920 + 3 * (th + gap) // where a new tile lands; the stack ends centred
  S.css = `.tint{position:absolute;inset:0;opacity:0}
.tile{position:absolute;left:${tx}px;top:${r(base)}px;width:${tw}px;height:${th}px;border-radius:${th * 0.24}px;background:#fff;box-shadow:0 16px 44px rgba(12,17,29,.16);display:flex;align-items:center;gap:${desk ? 30 : 28}px;padding:0 ${desk ? 26 : 24}px;opacity:0${desk ? '' : ';justify-content:center'}}
.tile i{width:${th - 44}px;height:${th - 44}px;border-radius:${(th - 44) * 0.26}px;display:flex;align-items:center;justify-content:center;flex:none}
.tile svg{width:60%;height:60%;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.tile b{font:700 ${desk ? 54 : 56}px Outfit,sans-serif;color:${INK};letter-spacing:-0.02em;white-space:nowrap}`
  inds.forEach((d, i) => {
    const t = i === 0 ? 0.4 * B : 3 * i * B
    S.under(`<div id="s10-bg${i}" class="tint" style="background:${d.tint}"></div>`)
    S.js(i ? `tl.set("#s10-bg${i}",{opacity:1},${r(t - 0.14)});tl.fromTo("#s10-bg${i}",{clipPath:"inset(0% 100% 0% 0%)"},{clipPath:"inset(0% 0% 0% 0%)",duration:0.45,ease:"power2.inOut"},${r(t - 0.14)});` : `tl.to("#s10-bg0",{opacity:1,duration:0.4,ease:"power1.inOut"},0.02);`)
    if (i === 0) S.still(d.still, 0); else S.still(d.still, t - 0.14, { wipe: 'right', dur: 0.4 })
    S.overlay(`<div id="s10-t${i}" class="tile"><i style="background:${d.mark}"><svg viewBox="0 0 24 24" style="stroke:${d.iconColor ?? '#fff'};fill:${d.fill ? d.iconColor : 'none'}"><path d="${d.icon}"/></svg></i><b>${d.name}</b></div>`)
    S.js(`tl.fromTo("#s10-t${i}",{opacity:0,y:${th + 120},scale:0.85},{opacity:1,y:0,scale:1,duration:0.42,ease:"back.out(1.6)"},${r(t - 0.12)});`)
    for (let k = 0; k < i; k++) S.js(`tl.to("#s10-t${k}",{y:${-(i - k) * (th + gap)},duration:0.42,ease:"back.out(1.4)"},${r(t - 0.12)});`)
    if (i) { S.sound(t - 0.16, i % 2 ? 'whoosh' : 'whoosh-short', 0.34); S.sound(t + 0.03, 'pop', 0.42); S.js(`tl.to("#s10-win",{scale:1.02,duration:0.12,yoyo:true,repeat:1,ease:"power1.inOut"},${r(t)});`) }
  })
})

// End card: the mark is performed, the name wipes in.
add('s11', 11, (S) => {
  S.noWindow = true
  const m = desk ? 150 : 170, fs = desk ? 124 : 104, wide = m + 36 + fs * 6.4, x = (C.W - wide) / 2, y = desk ? 330 : 700
  S.css = `.lock{position:absolute;left:${r(x)}px;top:${y}px;height:${m}px;display:flex;align-items:center;gap:36px}
.mark{width:${m}px;height:${m}px;border-radius:${m * 0.26}px;background:${BRAND};display:flex;align-items:center;justify-content:center;box-shadow:0 20px 50px rgba(70,95,255,.4);flex:none}
.mark svg{width:58%;height:58%;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
.name{font:700 ${fs}px Outfit,sans-serif;color:${INK};letter-spacing:-0.03em;white-space:nowrap}`
  S.overlay(`<div class="lock"><div id="s11-mark" class="mark"><svg viewBox="0 0 24 24"><path d="${SPARK}"/></svg></div><div id="s11-name" class="name">Poster Agent</div></div>`)
  S.js(`tl.fromTo("#s11-mark",{opacity:0,scale:0.2,rotation:-120},{opacity:1,scale:1,rotation:0,duration:0.5,ease:"back.out(2)"},0.02);tl.fromTo("#s11-name",{opacity:1,clipPath:"inset(0% 100% 0% 0%)",x:-30},{clipPath:"inset(0% 0% 0% 0%)",x:0,duration:0.5,ease:"power3.out"},0.3);`)
  S.sparkle(0.35, { x: x + m / 2, y: y + m / 2 }, { vol: 0.4 })
})

// The music: bars 1-16, then again from bar 9, so its second lift lands where the posters start. The phone's extra beats come off the repeat.
export const music = [{ at: 0, from: 0 }, { at: 16 * BAR, from: 8 * BAR - HOLD * B }]
