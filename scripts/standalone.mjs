import { build } from 'vite'
import { readFile, writeFile, mkdir } from 'node:fs/promises'
const output = await build({
  configFile: false,
  publicDir: false,
  build: {
    cssCodeSplit: false,
    write: false,
    assetsInlineLimit: 20_000_000,
    reportCompressedSize: false,
    rolldownOptions: { input: 'src/eclipse/index.ts', output: { format: 'iife', codeSplitting: false } },
  },
})
const files = output.output
const scripts = files.filter((f) => f.type === 'chunk')
const css = files.filter((f) => f.fileName.endsWith('.css'))
if (scripts.length !== 1 || css.length !== 1 || files.length !== 2)
  throw Error('Standalone build has external dependencies')
const credits = await Promise.all(
  [
    'node_modules/three/LICENSE',
    'src/eclipse/art/cinzel-license.txt',
    'src/eclipse/art/barlow-condensed-license.txt',
  ].map((f) => readFile(f, 'utf8')),
)
const page = `<!DOCTYPE html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>MVS | Blood Eclipse</title><style>${css[0].source}</style></head><body>
<div id="root"></div><script>${scripts[0].code.replace(/<\/script/gi, '<\\/script')}</script>
<!-- Gold chest by Kay Lousberg, KayKit Dungeon Remastered, CC0 1.0
${credits.join('\n')} --></body></html>`
await mkdir('dist', { recursive: true })
await writeFile('dist/Blood-Eclipse.html', page)
console.log('Standalone game ' + Math.round(page.length / 1024) + ' KiB')
