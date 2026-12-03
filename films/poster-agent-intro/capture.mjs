// Takes the real News screens for the video: node capture.mjs <desk|phone> <email> [appUrl] [apiUrl]
// Saves raw/<shape>/<name>.png and raw/<shape>/shots.json (where each named element sits, in CSS px).
import { readFileSync } from 'node:fs'
import { open } from '../../engine/capture-kit.mjs'

const [shape = 'desk', email = 'video-1@example.com', app = 'http://localhost:5181', api = 'http://localhost:8093'] = process.argv.slice(2)
const KEEP = Number(process.env.KEEP ?? 4) // kept stories: one Keep tap per beat of one bar
const NOTE = process.env.NOTE ?? 'Mention first-home buyers'
const { browser, page, view, out, shots, press, shot, see } = await open(shape)
const signIn = await page.request.post(`${api}/api/auth/dev`, { data: { email } })
if (signIn.status() !== 200) throw new Error(`sign-in as ${email} failed: ${signIn.status()}`)
await page.addInitScript((t) => {
  localStorage.setItem('broker-agent.jwt', t)
  // The video calls the product Poster Agent: swap the name on screen only.
  const swap = (n) => { if (n.nodeValue?.includes('Broker Agent')) n.nodeValue = n.nodeValue.replaceAll('Broker Agent', 'Poster Agent') }
  const walk = (root) => { const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); while (w.nextNode()) swap(w.currentNode) }
  new MutationObserver((ms) => ms.forEach((m) => (m.type === 'characterData' ? swap(m.target) : m.addedNodes.forEach((n) => (n.nodeType === 3 ? swap(n) : walk(n))))))
    .observe(document, { childList: true, subtree: true, characterData: true })
}, (await signIn.json()).token)

const step = (n) => page.locator(`section[aria-labelledby="step-${n}-h"]`)
/** The finished poster from its top edge: on a phone the page otherwise rests on the lower, text part. */
const posterTop = async () => {
  await step(4).locator('img').first().waitFor()
  // the poster is the largest picture of step 4 (the art style's thumbnail is another)
  await step(4).evaluate((el) => { const big = [...el.querySelectorAll('img, canvas')].sort((x, y) => y.offsetWidth * y.offsetHeight - x.offsetWidth * x.offsetHeight)[0]; big.dataset.poster = ''; scrollTo(0, big.getBoundingClientRect().top + scrollY - 150) })
  const preview = step(4).locator('[data-poster]')
  await shot('13-top', { preview })
}
if (process.env.ONLY === 'top') { // one more still of the account's current post: no AI call
  Object.assign(shots, JSON.parse(readFileSync(`${out}/shots.json`, 'utf8')).shots)
  await page.goto(`${app}/news`)
  await posterTop()
  await browser.close(); process.exit(0)
}

// 1. first visit
await page.goto(`${app}/news`)
await step(1).waitFor()
await shot('01-empty', { fetch: step(1).getByRole('button', { name: /^Fetch now/ }), sources: step(1).getByRole('button', { name: 'Sources & fetch' }) })

// 2. Sources & fetch: the daily time and the target number
await press(step(1).getByRole('button', { name: 'Sources & fetch' }))
const sheet = page.getByRole('dialog')
await sheet.waitFor()
await see(sheet.getByLabel('Daily fetch time')) // on a phone the time sits below the fold of the sheet
await shot('02-sources', { sheet, time: sheet.getByLabel('Daily fetch time'), target: sheet.getByLabel('Target stories') })
// Commercial feeds stay out of a public video: only government and web-page sources are read.
for (const name of (process.env.OFF ?? '7NEWS|ABC Business|Australian Broker|BrokerNews.com|MPA|realestate.com.au|SBS|The Adviser|AFR').split('|')) {
  const chip = sheet.getByRole('button', { name: new RegExp(name.replace('.', '\\.')) }).first()
  if (await chip.count()) await press(chip)
}
// Each change saves the profile; wait for the save, or its answer puts the old number back.
const saved = () => page.waitForResponse((r) => r.request().method() !== 'GET' && r.url().includes('/profile'))
await Promise.all([saved(), sheet.getByLabel('Daily fetch time').selectOption(process.env.TIME ?? '06:30')])
await sheet.getByLabel('Target stories').fill(String(KEEP))
await Promise.all([saved(), sheet.getByLabel('Target stories').blur()])
await see(sheet.getByLabel('Daily fetch time'))
await shot('03-time-set', { sheet, time: sheet.getByLabel('Daily fetch time'), target: sheet.getByLabel('Target stories') })
await page.keyboard.press('Escape')

// 3. fetch: only "before" and "after" are kept, the video draws its own wait
await press(step(1).locator('.empty').getByRole('button', { name: /^Fetch now/ }))
const keep = step(1).getByRole('button', { name: /^Keep/ })
await keep.nth(KEEP - 1).waitFor({ timeout: 120_000 })
await step(1).locator('.timed').waitFor({ state: 'detached', timeout: 120_000 }).catch(() => {})
await page.evaluate(() => scrollTo(0, 0))
const cards = step(1).locator('article')
await shot('04-stories', { card1: cards.nth(0), card2: cards.nth(1), card3: cards.nth(2), card4: cards.nth(3), keep1: keep.nth(0) })
// The "made to fit your work" scene: the same real screen in three industries' clothes (colour and a few words, made for the video).
const HOME = '<path d="M3 11 12 3l9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>', HEART = '<path d="M19 14c1.49-1.46 3-3.21 3-5.5A5.5 5.5 0 0 0 16.5 3c-1.76 0-3 .5-4.5 2-1.5-1.5-2.74-2-4.5-2A5.5 5.5 0 0 0 2 8.5c0 2.3 1.5 4.05 3 5.5l7 7Z"/>'
const PLANE = readFileSync('icons/lucide-plane.svg', 'utf8').replace(/^[\s\S]*?<svg[^>]*>/, '').replace('</svg>', '') // the same icon set the app uses
const DRESS = {
  immigration: { color: '#002664', mark: 'linear-gradient(135deg,#002664 0 60%,#d7153a 60%)', icon: PLANE, who: 'applicants', stories: [['Skilled visa round: what changed this month', 'Applicants waiting on an invitation will ask what this means for them.'], ['Partner visa wait times: the latest update', 'Families planning their move want to know how long it takes now.'], ['Student visas: new steps before you apply', 'Students ask early, so a clear list saves everyone time.']] },
  ndis: { color: '#6b2976', mark: '#6b2976', icon: HEART, iconColor: '#8dc63f', fill: true, who: 'participants', stories: [['NDIS pricing update: what providers need to know', 'Price changes shape what participants can book with their plan.'], ['Plan reviews: new steps for participants', 'A review is stressful, and a clear guide helps families get ready.'], ['Support at home: what is new this month', 'Families want to know which supports they can use now.']] },
  realestate: { color: '#d7153a', mark: '#d7153a', icon: HOME, who: 'buyers', stories: [['Auction results: how the weekend went', 'Buyers watch clearance rates to judge when to bid.'], ['First-home buyer demand: the latest numbers', 'First-home buyers want to know if now is their moment.'], ['Rental market: where prices moved', 'Landlords and tenants both ask what comes next.']] },
}
for (const [id, d] of Object.entries(DRESS)) {
  await page.evaluate((d) => {
    scrollTo(0, 0)
    document.documentElement.style.setProperty('--color-primary', d.color)
    document.documentElement.style.setProperty('--color-primary-hover', d.color)
    const mark = document.querySelector('[data-brand-mark]'), svg = mark?.querySelector('svg')
    if (mark && svg) { mark.style.background = d.mark; svg.innerHTML = d.icon; svg.style.stroke = d.iconColor ?? '#fff'; svg.style.fill = d.fill ? d.iconColor : 'none' }
    const text = (el, v) => { const w = document.createTreeWalker(el, NodeFilter.SHOW_TEXT); let n, last; while ((n = w.nextNode())) if (n.nodeValue.trim()) last = n; if (last) last.nodeValue = v }
    document.querySelectorAll('.why__label').forEach((el) => text(el, `Why your ${d.who} care`))
    document.querySelectorAll('section[aria-labelledby="step-1-h"] article').forEach((card, i) => {
      const s = d.stories[i]
      if (!s) return
      text(card.querySelector('h2, h3, h4'), s[0])
      text(card.querySelector('.why__text'), s[1])
      card.querySelectorAll('p:not(.why)').forEach((p) => { p.style.display = 'none' }) // the story's own words belong to another industry
    })
  }, d)
  await shot(`dress-${id}`, { card1: cards.nth(0), why: step(1).locator('.why').first(), brand: page.locator('[data-brand-mark]') })
}
await page.reload()
await keep.nth(KEEP - 1).waitFor()
if (process.env.STOP === 'stories') { await browser.close(); process.exit(0) } // a second industry needs only this screen
// The menu, for "coming soon" (a drawer on a phone)
const nav = { cases: page.getByRole('link', { name: 'Cases' }), lenders: page.getByRole('link', { name: 'Lenders' }), news: page.getByRole('link', { name: 'News' }) }
if (view.hasTouch) await press(page.locator('.app-header [data-side-toggle]'))
await shot('04-nav', nav)
if (view.hasTouch) await press(page.locator('[data-side-close]'))
// Each Keep tap: one still before (with the button's place) and one after, at the same scroll.
for (let i = 1; i <= KEEP; i++) {
  const b = keep.first()
  await b.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await shot(`05-pre-${i}`, { keep: b })
  await b.evaluate((el) => el.click()) // a DOM click: a real one would scroll first
  await shot(`05-keep-${i}`, { kept: page.locator('[aria-labelledby="kept-h"]') })
}

// 4. where to post, then the words. The main run is WhatsApp, so the words on screen are English.
const draftFor = async (platform, tag, lang) => {
  if (await step(2).getByRole('button', { name: 'Change' }).count()) await press(step(2).getByRole('button', { name: 'Change' }))
  const card = step(2).locator(`[data-platform="${platform}"]`)
  if (tag !== 'whatsapp') { await see(card); await press(card) }
  if (lang) {
    const langs = { langs: step(2).locator('.where__langs'), choice: step(2).getByRole('radio', { name: lang }) }
    await langs.langs.evaluate((el) => el.scrollIntoView({ block: 'center' }))
    await shot('06-lang-before', langs)
    await langs.choice.evaluate((el) => el.click())
    await shot('06-lang-after', langs)
  }
  const go = step(2).getByRole('button', { name: /^(Draft post|Rewrite for these settings)/ })
  if (tag !== 'whatsapp') await see(go)
  await shot(`06-where-${tag}`, { card, go, xiaohongshu: step(2).locator('[data-platform="xiaohongshu"]'), wechat: step(2).locator('[data-platform="wechat"]'), whatsapp: step(2).locator('[data-platform="whatsapp"]') })
  await press(go)
  const sure = page.getByRole('button', { name: 'Rewrite', exact: true })
  await sure.waitFor({ timeout: 2000 }).then(() => press(sure)).catch(() => {})
  await step(3).getByRole('button', { name: 'Confirm the text' }).waitFor({ timeout: 120_000 })
  await see(step(3))
}
const confirmAndDraw = async (tag) => {
  const confirm = step(3).getByRole('button', { name: 'Confirm the text' })
  await see(confirm)
  await shot(`11-confirm-${tag}`, { confirm })
  await press(confirm)
  const gen = step(4).getByRole('button', { name: /^Generate my post/ })
  await gen.waitFor()
  await shot(`12-confirmed-${tag}`, { step3: step(3) })
  await gen.evaluate((el) => el.scrollIntoView({ block: 'center' }))
  await shot(`12-gen-${tag}`, { gen, step4: step(4) })
  await press(gen)
  await step(4).getByRole('button', { name: /^Generate again/ }).waitFor({ timeout: 180_000 })
  await page.waitForFunction(() => !document.querySelector('[data-ai-pages] [role="status"]'), null, { timeout: 180_000 })
  await see(step(4))
  await shot(`13-poster-${tag}`, { step4: step(4), preview: step(4).locator('[data-preview]') })
  // The platform preview: first as the feed shows it, then opened.
  await press(step(4).locator('[data-preview]'))
  const preview = page.locator('dialog.preview[open]')
  const inFeed = preview.locator('img[alt*="tap to open"]').first()
  await inFeed.waitFor()
  await shot(`14-feed-${tag}`, { phone: preview, inFeed })
  await press(inFeed)
  await shot(`15-opened-${tag}`, { phone: preview })
  await page.keyboard.press('Escape')
  if (await preview.count()) await page.keyboard.press('Escape')
}

const cardOf = (id) => step(2).locator(`[data-platform="${id}"]`)
const cardBoxes = { xiaohongshu: cardOf('xiaohongshu'), wechat: cardOf('wechat'), whatsapp: cardOf('whatsapp'), step2: step(2) }
await cardOf('xiaohongshu').evaluate((el) => el.scrollIntoView({ block: 'center' }))
await shot('06-open', cardBoxes)
for (const id of ['xiaohongshu', 'wechat', 'whatsapp']) {
  await cardOf(id).evaluate((el) => el.click())
  await shot(`06-pick-${id}`, { ...cardBoxes, go: step(2).getByRole('button', { name: /^Draft post/ }) })
}
const draftGo = step(2).getByRole('button', { name: /^Draft post/ })
if (view.hasTouch) { await draftGo.evaluate((el) => el.scrollIntoView({ block: 'center' })); await shot('06-go', { go: draftGo }) } // below the fold on a phone
await draftFor('whatsapp', 'whatsapp')
const pencil = step(3).getByRole('button', { name: /^Change .+ point 1$/ })
const keptItems = page.locator('[aria-labelledby="kept-h"] .kept__list > *')
const flow = { pencil, step3: step(3), kept: page.locator('[aria-labelledby="kept-h"]') }
for (let i = 1; i <= KEEP; i++) { flow[`kept${i}`] = keptItems.nth(i - 1); flow[`point${i}`] = step(3).getByRole('button', { name: new RegExp(`^Change .+ point ${i}$`) }) }
await shot('07-words', flow)
await press(pencil)
const edit = step(3).locator('.line-edit')
await edit.waitFor()
await see(edit)
await shot('08-edit', { edit })
console.log('--- line edit ---\n' + await edit.innerText())
for (const c of ['Shorter', 'Longer', 'Warmer', 'More formal']) {
  const chip = edit.getByRole('button', { name: c }).or(edit.getByText(c, { exact: true })).first()
  await press(chip)
  await shot(`08-chip-${c.replace(' ', '-')}`, { chip })
}
const note = edit.getByPlaceholder(/^e\.g\./)
await note.fill(NOTE)
const polish = edit.getByRole('button', { name: /Polish with AI/ })
await shot('09-note', { note, polish })
await press(polish)
const use = edit.getByRole('button', { name: 'Use this' })
await use.waitFor({ timeout: 120_000 })
await step(3).locator('[data-busy]').waitFor({ state: 'detached', timeout: 120_000 })
await shot('10-polished', { edit, use, text: edit.locator('textarea').first() })
await press(use)
await shot('10-used', { pencil })
await confirmAndDraw('whatsapp')

for (const p of ['wechat', 'xiaohongshu']) {
  await draftFor(p, p)
  await confirmAndDraw(p)
}
await draftFor('wechat', 'wechat-en', 'English')
await confirmAndDraw('wechat-en')
if (view.hasTouch) await posterTop()
await browser.close()
