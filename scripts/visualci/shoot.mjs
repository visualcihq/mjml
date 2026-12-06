// Screenshots each rendered email at desktop and mobile widths, for VisualCI.
//
//   node scripts/visualci/shoot.mjs <html-dir> <out-dir>
//
// Writes <out-dir>/desktop/<name>.png (800px wide) and <out-dir>/mobile/<name>.png
// (375px wide, below MJML's default 480px breakpoint). Needs the `playwright`
// package and a Chromium it can launch (the Playwright container has both).
import { readdirSync, mkdirSync } from 'node:fs'
import { join, resolve, basename } from 'node:path'
import { pathToFileURL } from 'node:url'
import { chromium } from 'playwright'

const [htmlDir, outDir] = process.argv.slice(2)
const files = readdirSync(htmlDir).filter((f) => f.endsWith('.html')).sort()
const browser = await chromium.launch()
let shots = 0
for (const [device, width] of [['desktop', 800], ['mobile', 375]]) {
  const page = await browser.newPage({ viewport: { width, height: 600 }, deviceScaleFactor: 1 })
  mkdirSync(join(outDir, device), { recursive: true })
  for (const f of files) {
    await page.goto(pathToFileURL(resolve(htmlDir, f)).href, { waitUntil: 'networkidle' })
    await page.evaluate(() => document.fonts.ready)
    await page.screenshot({ path: join(outDir, device, `${basename(f, '.html')}.png`), fullPage: true, animations: 'disabled' })
    shots++
  }
  await page.close()
}
await browser.close()
console.log(`done: ${shots} screenshots`)
