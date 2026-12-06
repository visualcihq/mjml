// Renders every MJML example in the docs to HTML, for VisualCI.
//
//   node scripts/visualci/render.js <out-dir>
//
// Takes each ```xml or ```html block that contains <mjml> from doc/*.md and
// packages/*/README.md, compiles it with this commit's mjml (run `yarn build`
// first) and writes <out-dir>/<file>-<n>.html.
const fs = require('fs')
const path = require('path')
const mjml2html = require('../../packages/mjml')

const root = path.join(__dirname, '..', '..')
const out = process.argv[2]
if (!out) {
  console.error('usage: render.js <out-dir>')
  process.exit(2)
}
fs.mkdirSync(out, { recursive: true })

const files = [
  ...fs.readdirSync(path.join(root, 'doc')).filter((f) => f.endsWith('.md')).map((f) => `doc/${f}`),
  ...fs.readdirSync(path.join(root, 'packages'))
    .map((p) => `packages/${p}/README.md`)
    .filter((f) => fs.existsSync(path.join(root, f))),
].sort()

async function main() {
let count = 0
let failed = 0
for (const file of files) {
  const text = fs.readFileSync(path.join(root, file), 'utf8')
  const blocks = [...text.matchAll(/^```(?:xml|html)\s*\n([\s\S]*?)^```/gm)]
    .map((m) => m[1])
    .filter((b) => b.includes('<mjml'))
  const base = file.startsWith('doc/') ? path.basename(file, '.md') : file.split('/')[1]
  for (const [i, xml] of blocks.entries()) {
    const name = blocks.length > 1 ? `${base}-${i + 1}` : base
    try {
      // mjml2html returns a promise in MJML 5.
      const { html } = await mjml2html(xml, { validationLevel: 'soft', filePath: path.join(root, path.dirname(file)) })
      fs.writeFileSync(path.join(out, `${name}.html`), html)
      count++
    } catch (e) {
      failed++
      console.log(`failed: ${file} #${i + 1}: ${String(e).split('\n')[0]}`)
    }
  }
}
console.log(`done: ${count} emails, ${failed} failed`)
}

main()
