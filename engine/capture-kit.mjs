// The capture side of the engine: a browser in the film's shape, and stills that record where each named element sits.
// A film's capture.mjs signs in and walks its own app with these. Run in the film's folder.
import { mkdirSync, writeFileSync } from 'node:fs'
import { chromium } from 'playwright'

/** Opens the browser for <desk|phone>; stills go to raw/<shape> (or OUT). */
export async function open(shape) {
  if (shape !== 'desk' && shape !== 'phone') throw new Error(`shape is desk or phone, not ${shape}`)
  const view = shape === 'phone'
    ? { viewport: { width: 390, height: 844 }, deviceScaleFactor: 3, hasTouch: true, isMobile: true }
    : { viewport: { width: 1920, height: 1080 }, deviceScaleFactor: 2 }
  const out = process.env.OUT ?? `raw/${shape}`
  mkdirSync(out, { recursive: true })
  const browser = await chromium.launch()
  const page = await (await browser.newContext(view)).newPage()
  const shots = {}
  const press = (l) => (view.hasTouch ? l.tap() : l.click())
  /** One still, with the on-screen box of each named element (the video's cursor and zoom targets). */
  const shot = async (name, targets = {}) => {
    await page.waitForTimeout(400) // let transitions end
    const boxes = {}
    for (const [k, l] of Object.entries(targets)) boxes[k] = (await l.count()) ? await l.first().boundingBox() : null // not every element is on a phone
    await page.screenshot({ path: `${out}/${name}.png` })
    shots[name] = { scrollY: await page.evaluate(() => scrollY), boxes }
    writeFileSync(`${out}/shots.json`, JSON.stringify({ viewport: view.viewport, scale: view.deviceScaleFactor, shots }, null, 1))
    console.log('shot', name)
  }
  const see = (l) => l.first().scrollIntoViewIfNeeded()
  return { browser, page, view, out, shots, press, shot, see }
}
