// The engine: turns real screens (raw/<shape>/shots.json), a beat grid (beats.json) and captions (captions.json)
// into a hyperframes project in out/<shape>. It knows no app: a film's scenes.mjs imports these helpers. Run in the film's folder.
import { cpSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'

export const shape = process.argv[2] ?? 'desk'
if (shape !== 'desk' && shape !== 'phone') throw new Error(`shape is desk or phone, not ${shape}`)
export const desk = shape === 'desk'
const look = JSON.parse(readFileSync('film.json', 'utf8')) // { brand, ink, captionIcons: { <icon file name>: colour } }
const beats = JSON.parse(readFileSync('beats.json', 'utf8'))
const captions = JSON.parse(readFileSync('captions.json', 'utf8'))
export const { shots } = JSON.parse(readFileSync(`raw/${shape}/shots.json`, 'utf8'))
export const B = beats.beat, BAR = beats.bar
const out = `out/${shape}`
export const C = desk
  ? { W: 1920, H: 1080, vw: 1920, vh: 1080, s0: 0.78, wy: 36, cx: 960, cy: 440, zoom: 1.6, cursor: 76, radius: 18, bezel: 0 }
  : { W: 1080, H: 1920, vw: 390, vh: 844, s0: 1.6, wy: 140, cx: 540, cy: 780, zoom: 2.3, cursor: 104, radius: 46, bezel: 10 }
C.ww = C.vw * C.s0; C.wh = C.vh * C.s0; C.wx = (C.W - C.ww) / 2
export const BRAND = look.brand, INK = look.ink
const rgb = [1, 3, 5].map((i) => parseInt(BRAND.slice(i, i + 2), 16)).join(',')
export const SPARK = 'M9.94 15.5A2 2 0 0 0 8.5 14.06l-6.14-1.58a.5.5 0 0 1 0-.96L8.5 9.94A2 2 0 0 0 9.94 8.5l1.58-6.14a.5.5 0 0 1 .96 0l1.58 6.14a2 2 0 0 0 1.44 1.44l6.14 1.58a.5.5 0 0 1 0 .96l-6.14 1.58a2 2 0 0 0-1.44 1.44l-1.58 6.14a.5.5 0 0 1-.96 0z' // lucide "sparkle": the star of every wait, sparkle and wand
export const r = (n) => Math.round(n * 1000) / 1000
export const box = (shot, name) => { const b = shots[shot]?.boxes[name]; if (!b) throw new Error(`no box ${shot}.${name}`); return b }
const mid = (b) => ({ x: b.x + b.width / 2, y: b.y + b.height / 2 })
const sfx = [] // { t (film seconds), name, vol }

mkdirSync(`${out}/compositions`, { recursive: true })
mkdirSync(`${out}/assets/screens`, { recursive: true })
const used = new Set()
export const img = (name) => { if (!shots[name]) throw new Error(`no shot ${name}`); used.add(name); return `assets/screens/${name}.png` }

/** One scene: real stills in a window, a camera on it, a cursor, video-drawn waits and sparkles. Times are scene-local seconds. */
function scene(id, startBeat, beatCount, build) {
  const start = startBeat * B, dur = beatCount * B
  const html = [], over = [], js = [], stills = []
  let cam = { x: 0, y: 0, z: 1 }, n = 0
  const uid = (k) => `${id}-${k}${n++}`
  const toFrame = (p) => ({ x: cam.x + cam.z * (C.wx + C.s0 * p.x), y: cam.y + cam.z * (C.wy + C.s0 * p.y) })
  const S = {
    id, dur, B, BAR,
    still(name, t = 0, o = {}) { // show a still from t (instant, or o.fade seconds, or o.wipe 'down' | 'right')
      const el = uid('i'); stills.push(`<img id="${el}" class="still" src="${img(name)}" alt="">`)
      if (o.wipe) js.push(`tl.set("#${el}",{opacity:1},${r(t)});tl.fromTo("#${el}",{clipPath:"${o.wipe === 'down' ? 'inset(0% 0% 100% 0%)' : 'inset(0% 100% 0% 0%)'}"},{clipPath:"inset(0% 0% 0% 0%)",duration:${o.dur ?? 0.7},ease:"power2.inOut"},${r(t)});`)
      else if (o.fade) js.push(`tl.fromTo("#${el}",{opacity:0},{opacity:1,duration:${o.fade},ease:"none"},${r(t)});`)
      else js.push(`tl.set("#${el}",{opacity:1},${r(t)});`)
      S.last = { el, name }; return el
    },
    slide(name, t, d = 0.3) { // the page scrolls to the next still
      const from = S.last, dy = (shots[name].scrollY - shots[from.name].scrollY) * C.s0
      const el = S.still(name, t)
      js.push(`tl.fromTo("#${el}",{y:${r(dy)}},{y:0,duration:${d},ease:"power2.inOut"},${r(t)});tl.to("#${from.el}",{y:${r(-dy)},duration:${d},ease:"power2.inOut"},${r(t)});`)
      return el
    },
    cam(t, target, o = {}) { // target: a box, or null for the whole window
      const d = o.dur ?? 0.5
      if (!target) cam = { x: 0, y: 0, z: 1 }
      else { const z = (o.zoom ?? C.zoom) / C.s0, m = mid(target); cam = { z, x: (o.cx ?? C.cx) - z * (C.wx + C.s0 * (m.x + (o.dx ?? 0))), y: (o.cy ?? C.cy) - z * (C.wy + C.s0 * (m.y + (o.dy ?? 0))) } }
      js.push(d ? `tl.to("#${id}-cam",{x:${r(cam.x)},y:${r(cam.y)},scale:${r(cam.z)},duration:${d},ease:"${o.ease ?? 'power3.inOut'}"},${r(t)});` : `tl.set("#${id}-cam",{x:${r(cam.x)},y:${r(cam.y)},scale:${r(cam.z)}},${r(t)});`)
    },
    camRaw(t, c, d = 0) { cam = c; js.push(d ? `tl.to("#${id}-cam",{x:${r(c.x)},y:${r(c.y)},scale:${r(c.z)},duration:${d},ease:"power3.inOut"},${r(t)});` : `tl.set("#${id}-cam",{x:${r(c.x)},y:${r(c.y)},scale:${r(c.z)}},${r(t)});`) },
    under(markup) { html.push(markup) }, // behind the window
    wand(t, a, z, d = 0.42) { // a star flies from a to z (frame px) and sheds small stars all the way; nothing stays joined
      const mx = (a.x + z.x) / 2, N = 26, tints = [BRAND, '#ffb020', '#8ea0ff']
      const at = (u) => { const v = 1 - u, f = (p0, p1, p2, p3) => v * v * v * p0 + 3 * v * v * u * p1 + 3 * v * u * u * p2 + u * u * u * p3; return { x: f(a.x, mx, mx, z.x), y: f(a.y, a.y, z.y, z.y) } }
      for (let j = 0; j < N; j++) {
        const el = uid('s'), p = at(j / N), sz = 18 + ((j * 7) % 5) * 7, off = (((j * 5) % 7) - 3) * 4
        over.push(`<svg id="${el}" class="spark" viewBox="0 0 24 24" style="left:${r(p.x - sz / 2)}px;top:${r(p.y + off - sz / 2)}px;width:${sz}px;height:${sz}px;fill:${tints[j % 3]}"><path d="${SPARK}"/></svg>`)
        js.push(`tl.fromTo("#${el}",{opacity:1,scale:1.2,x:0,y:0,rotation:0},{opacity:0,scale:0.15,x:${(j % 3 - 1) * 10},y:${14 + (j % 4) * 6},rotation:${j % 2 ? 120 : -120},duration:0.7,ease:"power2.in",immediateRender:false},${r(t + d * j / N)});`)
      }
      const h = uid('s'), hs = 46, steps = 8
      over.push(`<svg id="${h}" class="spark wandhead" viewBox="0 0 24 24" style="left:${r(a.x - hs / 2)}px;top:${r(a.y - hs / 2)}px;width:${hs}px;height:${hs}px"><path d="${SPARK}"/></svg>`)
      const kf = Array.from({ length: steps }, (_, i) => { const p = at((i + 1) / steps); return `{x:${r(p.x - a.x)},y:${r(p.y - a.y)},rotation:${(i + 1) * 45},duration:${r(d / steps)},ease:"none"}` }).join(',')
      js.push(`tl.fromTo("#${h}",{opacity:1,scale:1,x:0,y:0,rotation:0},{keyframes:[${kf}],immediateRender:false},${r(t)});tl.set("#${h}",{opacity:0},${r(t + d)});`)
    },
    drift(t, d, by = 1.04) { js.push(`tl.to("#${id}-cam",{scale:${r(cam.z * by)},x:${r(cam.x - (by - 1) * cam.z * C.cx)},y:${r(cam.y - (by - 1) * cam.z * C.cy)},duration:${d},ease:"none"},${r(t)});`) },
    point(target, o = {}) { const m = mid(target); return toFrame({ x: m.x + (o.dx ?? 0), y: m.y + (o.dy ?? 0) }) },
    cursorAt(p) { js.push(`tl.set("#${id}-cur",{x:${r(p.x)},y:${r(p.y)},opacity:1},0);`) },
    move(t, p, d = 0.45) { js.push(`tl.to("#${id}-cur",{x:${r(p.x)},y:${r(p.y)},opacity:1,duration:${d},ease:"power2.inOut"},${r(t)});`) },
    click(t, p, o = {}) { // the press, a ring, and its sound one frame later
      const ring = uid('r'); over.push(`<div id="${ring}" class="ring" style="left:${r(p.x - 40)}px;top:${r(p.y - 40)}px"></div>`)
      js.push(`tl.to("#${id}-cur",{scale:0.82,duration:0.06,ease:"power2.in"},${r(t - 0.06)});tl.to("#${id}-cur",{scale:1,duration:0.18,ease:"back.out(3)"},${r(t)});tl.fromTo("#${ring}",{opacity:0.9,scale:0.3},{opacity:0,scale:1.7,duration:0.4,ease:"power2.out",immediateRender:false},${r(t)});`)
      sfx.push({ t: start + t + 0.03, name: o.sound ?? 'click', vol: o.vol ?? 0.5 })
    },
    hideCursor(t) { js.push(`tl.to("#${id}-cur",{opacity:0,duration:0.15},${r(t)});`) },
    wait(t, d, o = {}) { // the video's own wait: a bar that fills in d seconds (never the app's real speed), then a sparkle
      if (d > 2) throw new Error(`a wait of ${d}s is over the 2 s limit`)
      const w = uid('w'), y = o.y ?? C.cy
      over.push(`<div id="${w}" class="wait" style="left:${C.W / 2 - 300}px;top:${y - 38}px"><svg viewBox="0 0 24 24"><path d="${SPARK}"/></svg><div class="wait__track"><div id="${w}-f" class="wait__fill"></div></div></div>`)
      js.push(`tl.to("#${id}-veil",{opacity:0.55,duration:0.15},${r(t)});tl.fromTo("#${w}",{opacity:0,scale:0.85},{opacity:1,scale:1,duration:0.18,ease:"back.out(2)"},${r(t)});tl.fromTo("#${w}-f",{scaleX:0},{scaleX:1,duration:${r(d - 0.1)},ease:"power1.inOut"},${r(t + 0.08)});tl.to("#${w}",{opacity:0,scale:1.15,duration:0.14,ease:"power2.in"},${r(t + d - 0.02)});tl.to("#${id}-veil",{opacity:0,duration:0.2},${r(t + d)});`)
      S.sparkle(t + d, { x: C.W / 2, y })
    },
    sparkle(t, p, o = {}) { // stars fly out from p; its sound one frame later
      const k = o.count ?? 7, size = o.size ?? (desk ? 54 : 70)
      for (let i = 0; i < k; i++) {
        const el = uid('s'), a = (i / k) * Math.PI * 2 + 0.4, dist = (o.dist ?? (desk ? 210 : 260)) * (0.7 + 0.3 * ((i * 7) % 5) / 4), sz = size * (0.5 + 0.5 * ((i * 3) % 4) / 3)
        over.push(`<svg id="${el}" class="spark" viewBox="0 0 24 24" style="left:${r(p.x - sz / 2)}px;top:${r(p.y - sz / 2)}px;width:${r(sz)}px;height:${r(sz)}px"><path d="${SPARK}"/></svg>`)
        js.push(`tl.fromTo("#${el}",{opacity:1,scale:0.2,x:0,y:0,rotation:0},{opacity:0,scale:1,x:${r(Math.cos(a) * dist)},y:${r(Math.sin(a) * dist)},rotation:${i % 2 ? 90 : -90},duration:0.75,ease:"power3.out",immediateRender:false},${r(t)});`)
      }
      if (o.sound !== false) sfx.push({ t: start + t + 0.03, name: o.sound ?? 'notification', vol: o.vol ?? 0.4 })
    },
    inWindow(markup) { stills.push(markup) },
    glow(t, b, d, o = {}) { // a lit outline with a shine across it: "this changed"
      const g = uid('g'), pad = o.pad ?? 6
      stills.push(`<div id="${g}" class="glow" style="left:${S.px(b.x - pad)}px;top:${S.px(b.y - pad)}px;width:${S.px(b.width + 2 * pad)}px;height:${S.px(b.height + 2 * pad)}px"><div id="${g}-s" class="glow__shine"></div></div>`)
      js.push(`tl.fromTo("#${g}",{opacity:0,scale:1.04},{opacity:1,scale:1,duration:0.3,ease:"back.out(2)",immediateRender:false},${r(t)});`)
      for (let k = 0; k * B < d - 0.5; k++) js.push(`tl.fromTo("#${g}-s",{xPercent:-120},{xPercent:420,duration:0.7,ease:"power1.inOut",immediateRender:false},${r(t + 0.1 + k * 2 * B)});`)
      for (let k = 2; k * B < d - 0.3; k++) js.push(`tl.to("#${g}",{opacity:0.55,duration:${r(B / 2)},yoyo:true,repeat:1,ease:"sine.inOut"},${r(t + k * B - B / 2)});`)
    }, // drawn by the video, in the window's own px (css px * s0)
    overlay(markup) { over.push(markup) },
    js(code) { js.push(code) },
    sound(t, name, vol) { sfx.push({ t: start + t, name, vol }) },
    px: (v) => r(v * C.s0),
    noWindow: false, css: '',
  }
  build(S)
  const win = S.noWindow ? '' : `<div id="${id}-cam" class="cam"><div id="${id}-win" class="win">${stills.join('')}<div id="${id}-veil" class="veil"></div></div></div>`
  writeFileSync(`${out}/compositions/${id}.html`, `<template>
<style>
#root{position:absolute;inset:0;overflow:hidden;font-family:Outfit,sans-serif;background:radial-gradient(120% 90% at 50% 0%,#e9edff 0%,#f6f7fb 55%,#f9fafb 100%)}
.cam{position:absolute;left:0;top:0;width:${C.W}px;height:${C.H}px;transform-origin:0 0}
.win{position:absolute;left:${r(C.wx)}px;top:${C.wy}px;width:${r(C.ww)}px;height:${r(C.wh)}px;border-radius:${C.radius}px;overflow:hidden;background:#fff;box-shadow:0 30px 80px rgba(12,17,29,.18),0 0 0 ${C.bezel || 1}px ${C.bezel ? INK : 'rgba(12,17,29,.08)'}}
.still{position:absolute;left:0;top:0;width:100%;height:100%;opacity:0}
.veil{position:absolute;inset:0;background:#fff;opacity:0}
.cur{position:absolute;left:0;top:0;width:${C.cursor}px;height:${C.cursor}px;opacity:0;transform-origin:10% 10%;filter:drop-shadow(0 6px 10px rgba(12,17,29,.35))}
.ring{position:absolute;width:80px;height:80px;border-radius:50%;border:5px solid ${BRAND};opacity:0}
.wait{position:absolute;width:600px;height:76px;border-radius:38px;background:#fff;box-shadow:0 18px 50px rgba(12,17,29,.2);display:flex;align-items:center;gap:20px;padding:0 30px;opacity:0}
.wait svg{width:34px;height:34px;fill:${BRAND};flex:none}
.wait__track{flex:1;height:14px;border-radius:7px;background:#e4e7ec;overflow:hidden}
.wait__fill{width:100%;height:100%;border-radius:7px;background:${BRAND};transform-origin:0 50%}
.spark{position:absolute;fill:${BRAND};opacity:0}
.wandhead{fill:#fff;stroke:${BRAND};stroke-width:1.5;filter:drop-shadow(0 0 10px ${BRAND}) drop-shadow(0 0 5px #ffb020)}
.glow{position:absolute;border-radius:${r(12 * C.s0)}px;box-shadow:0 0 0 ${r(3 * C.s0)}px ${BRAND},0 0 ${r(34 * C.s0)}px ${r(8 * C.s0)}px rgba(${rgb},.5);opacity:0;overflow:hidden}
.glow__shine{position:absolute;top:0;left:0;width:30%;height:100%;background:linear-gradient(100deg,#fff0,#ffffffcc,#fff0)}
${S.css}
</style>
<div id="root" data-composition-id="${id}" data-width="${C.W}" data-height="${C.H}">
${html.join('\n')}${win}
${over.join('\n')}
${S.noWindow ? '' : `<svg id="${id}-cur" class="cur" viewBox="0 0 24 24"><path d="M3 2l7.5 19 2.6-7.9L21 10.5z" fill="#0c111d" stroke="#fff" stroke-width="1.6" stroke-linejoin="round"/></svg>`}
</div>
<script>
(() => {
const tl = gsap.timeline({ paused: true });
${js.join('\n')}
tl.set({}, {}, ${r(dur)});
window.__timelines["${id}"] = tl;
})();
</script>
</template>
`)
  return { id, start, dur }
}

export const off = { x: C.W + 150, y: C.H + 150 } // where the cursor waits, off screen
const scenes = []
let at = 0
export const add = (id, beatCount, build) => { scenes.push(scene(id, at, beatCount, build)); at += beatCount }
export const union = (...bs) => { const x = Math.min(...bs.map((b) => b.x)), y = Math.min(...bs.map((b) => b.y)); return { x, y, width: Math.max(...bs.map((b) => b.x + b.width)) - x, height: Math.max(...bs.map((b) => b.y + b.height)) - y } }

/** Called once, after the film has added its scenes: captions, sound and the hyperframes project. */
export function finish(film) {
// Captions: one host, kinetic words. Times are beats, local to the scene. A chunk is text (*word* = the emphasised word) or a platform icon.
const ICON = look.captionIcons ?? {}
const iconPath = (n) => readFileSync(`icons/${n}.svg`, 'utf8').match(/<path d="([^"]+)"/)[1]
const total = at * B
const capCfg = desk ? { size: 58, bottom: 64, max: 1500, big: 118, bigTop: 270 } : { size: 60, bottom: 290, max: 900, big: 92, bigTop: 560 }
let capHtml = '', capJs = ''
captions.forEach((c0, i) => {
  const c = { ...c0, ...(c0[shape] ?? {}) } // a group's own changes for one shape
  const sc = scenes.find((s) => s.id === c.scene)
  if (!sc) throw new Error(`caption for unknown scene ${c.scene}`)
  const T = (beat) => sc.start + beat * B, start = T(c.from), end = T(c.to)
  let w = 0, body = '', anim = ''
  c.chunks.forEach(([beat, what], ci) => {
    const last = ci === c.chunks.length - 1 && c.chunks.length > 1
    if (typeof what === 'object') { // a platform's icon, popping in
      const id = `c${i}w${w++}`
      body += `<span id="${id}" class="w ic" style="background:${ICON[what.icon]}"><svg viewBox="0 0 24 24"><path d="${iconPath(what.icon)}"/></svg></span> `
      anim += `tl.fromTo("#${id}",{opacity:0,scale:0.2,rotation:-30},{opacity:1,scale:1,rotation:0,duration:0.34,ease:"back.out(3)"},${r(T(beat))});\n`
      return
    }
    what.split(' ').forEach((word, wi) => {
      const id = `c${i}w${w++}`, em = /^\*.*\*$/.test(word.replace(/[.,?!]$/, '')) || /^\*/.test(word)
      body += `<span id="${id}" class="w${em ? ' em' : last ? ' hi' : ''}">${word.replaceAll('*', '')}</span> `
      anim += em
        ? `tl.fromTo("#${id}",{opacity:0,y:20,scale:2.2,rotation:-8},{opacity:1,y:0,scale:1,rotation:0,duration:0.36,ease:"back.out(1.8)"},${r(T(beat) + wi * 0.07)});tl.to("#${id}",{scale:1.12,duration:0.14,yoyo:true,repeat:1,ease:"sine.inOut"},${r(T(beat) + wi * 0.07 + B)});\n`
        : `tl.fromTo("#${id}",{opacity:0,y:${c.style === 'big' ? 60 : 34},scale:0.6,rotation:${wi % 2 ? 5 : -5}},{opacity:1,y:0,scale:1,rotation:0,duration:0.3,ease:"back.out(2.4)"},${r(T(beat) + wi * 0.07)});\n`
    })
  })
  if (c.flip) { // a flip board: one slot, each option turns over into the next
    body += `<span class="flip">${c.flip.map(([, word], k) => `<span id="c${i}f${k}" class="fw">${word}</span>`).join('')}</span>`
    c.flip.forEach(([beat], k) => {
      anim += `tl.fromTo("#c${i}f${k}",{opacity:0,rotationX:-90},{opacity:1,rotationX:0,duration:0.22,ease:"back.out(2)",immediateRender:false},${r(T(beat))});\n`
      if (k < c.flip.length - 1) anim += `tl.to("#c${i}f${k}",{opacity:0,rotationX:90,duration:0.14,ease:"power2.in"},${r(T(c.flip[k + 1][0]) - 0.14)});\n`
    })
  }
  capHtml += `<div id="c${i}" class="cap cap--${c.style ?? 'low'}"><p>${body.trim()}</p></div>\n`
  capJs += `tl.set("#c${i}",{opacity:1,visibility:"visible"},${r(start)});tl.fromTo("#c${i} p",{scale:0.92},{scale:1,duration:0.2,ease:"back.out(2)"},${r(start)});\n${anim}` + (c.hold ? '' : `tl.to("#c${i}",{opacity:0,duration:0.12,ease:"power2.in"},${r(end - 0.12)});tl.set("#c${i}",{opacity:0,visibility:"hidden"},${r(end)});\n`)
})
writeFileSync(`${out}/compositions/captions.html`, `<template>
<style>
#root{position:absolute;inset:0;font-family:Outfit,sans-serif;pointer-events:none}
.cap{position:absolute;left:0;width:100%;text-align:center;opacity:0;visibility:hidden;overflow:visible}
.cap p{display:inline-block;max-width:${capCfg.max}px;margin:0;text-wrap:balance}
.cap--low,.cap--icons{bottom:${capCfg.bottom}px}
.cap--low p,.cap--icons p{font-weight:700;font-size:${capCfg.size}px;line-height:1.16;color:${INK};background:rgba(255,255,255,.96);border-radius:30px;padding:16px 38px;box-shadow:0 14px 44px rgba(12,17,29,.2)}
.cap--big{top:${capCfg.bigTop}px}
.cap--big p{font-weight:800;font-size:${capCfg.big}px;line-height:1.05;letter-spacing:-0.03em;color:${INK}}
.cap--end{top:${desk ? 560 : 960}px}
.cap--end p{font-weight:600;font-size:${desk ? 64 : 62}px;color:#344054}
.w{display:inline-block}
.hi{color:${BRAND}}
.em{font-family:"Playfair Display",serif;font-style:italic;font-weight:700;font-size:1.5em;line-height:0.9;color:${BRAND};padding:0 0.08em}
.ic{width:1.25em;height:1.25em;border-radius:0.3em;vertical-align:-0.3em;margin:0 0.08em;box-shadow:0 6px 16px rgba(12,17,29,.2)}
.ic svg{display:block;width:68%;height:68%;margin:16%;fill:#fff}
.cap--icons p{padding:20px 34px}
.cap--icons .ic{width:1.9em;height:1.9em;margin:0 0.22em}
.flip{display:inline-grid;vertical-align:bottom;margin-left:0.25em;text-align:left}
.fw{grid-area:1/1;color:${BRAND};opacity:0;transform-origin:50% 60%;white-space:nowrap}
</style>
<div id="root" data-composition-id="captions" data-width="${C.W}" data-height="${C.H}">
${capHtml}</div>
<script>
(() => {
const tl = gsap.timeline({ paused: true });
gsap.set(".fw", { transformPerspective: 500 });
${capJs}tl.set({}, {}, ${r(total)});
window.__timelines["captions"] = tl;
})();
</script>
</template>
`)

// Sound. The music plays as the film's `music` parts ({ at, from } in seconds; from counts from the first bar): default, straight through.
const DUR = { click: 0.37, pop: 0.72, sparkle: 1.8, notification: 2.45, chime: 2.5, typing: 1.5, whoosh: 0.57, 'whoosh-short': 0.57 }
mkdirSync(`${out}/assets/sfx`, { recursive: true })
const lanes = []
const audio = sfx.sort((a, b) => a.t - b.t).map((s, i) => {
  if (!DUR[s.name]) throw new Error(`unknown sound ${s.name}`)
  let lane = lanes.findIndex((end) => end <= s.t); if (lane < 0) lane = lanes.length
  lanes[lane] = s.t + DUR[s.name]
  return `<audio id="fx${i}" class="clip" src="assets/sfx/${s.name}.mp3" data-start="${r(s.t)}" data-duration="${DUR[s.name]}" data-track-index="${10 + lane}" data-volume="${s.vol}"></audio>`
})
const parts = film.music ?? [{ at: 0, from: 0 }]
const music = parts.map((m, i) => {
  const end = i === parts.length - 1
  return `<audio id="music-${'abcdefgh'[i]}" class="clip" src="assets/music.mp3" data-start="${r(m.at)}" data-duration="${r(end ? total - m.at : parts[i + 1].at - m.at + 0.03)}" data-media-start="${r(beats.trackStart + m.from)}" data-track-index="${5 + i}" data-volume="0.4" data-fade-in="${i ? 0.03 : 0.05}" data-fade-out="${end ? r(BAR) : 0.03}"></audio>`
}).join('\n')
// LAYER=picture|captions|music|sfx writes the film with that layer alone, for a video editor; unset = the whole film
const LAYER = process.env.LAYER, on = (l) => !LAYER || LAYER === l
writeFileSync(`${out}/index.html`, `<!doctype html>
<html lang="en" data-resolution="${desk ? 'landscape' : 'portrait'}">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=${C.W}, height=${C.H}">
<script src="https://cdn.jsdelivr.net/npm/gsap@3.15.0/dist/gsap.min.js"></script>
<style>*{box-sizing:border-box}html,body{margin:0;width:${C.W}px;height:${C.H}px;overflow:hidden;background:${LAYER === 'captions' ? 'transparent' : '#f9fafb'}}</style>
</head>
<body>
<div id="root" data-composition-id="main" data-start="0" data-duration="${r(total)}" data-width="${C.W}" data-height="${C.H}" data-fps="30">
${!on('picture') ? '' : scenes.map((s) => `<div id="${s.id}" data-composition-id="${s.id}" data-composition-src="compositions/${s.id}.html" data-start="${r(s.start)}" data-duration="${r(s.dur)}" data-track-index="1" data-track-kind="graphics" data-width="${C.W}" data-height="${C.H}"></div>`).join('\n')}
${on('captions') ? `<div id="captions" data-composition-id="captions" data-composition-src="compositions/captions.html" data-start="0" data-duration="${r(total)}" data-track-index="2" data-track-kind="captions" data-width="${C.W}" data-height="${C.H}" style="z-index:50"></div>` : ''}
${on('music') ? music : ''}
${on('sfx') ? audio.join('\n') : ''}
</div>
<script>
window.__timelines = window.__timelines || {};
window.__timelines["main"] = gsap.timeline({ paused: true }).set({}, {}, ${r(total)});
</script>
</body>
</html>
`)
for (const name of used) cpSync(`raw/${shape}/${name}.png`, `${out}/assets/screens/${name}.png`)
for (const name of new Set(sfx.map((s) => s.name))) cpSync(`${process.env.SFX}/${name}.mp3`, `${out}/assets/sfx/${name}.mp3`)
cpSync(`${process.env.SFX}/CREDITS.md`, `${out}/assets/sfx/CREDITS.md`)
cpSync(`music/${beats.track}`, `${out}/assets/music.mp3`)
cpSync(fileURLToPath(new URL('./project/', import.meta.url)), out, { recursive: true })
console.log(JSON.stringify({ shape, seconds: r(total), beats: at, scenes: scenes.map((s) => `${s.id}@${r(s.start)}`), sounds: sfx.length, stills: used.size }))
}
