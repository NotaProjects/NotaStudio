import { copyFileSync, cpSync } from 'node:fs'
import { createRequire } from 'node:module'
import { dirname, join } from 'node:path'

for (const file of ['LICENSE', 'THIRD_PARTY.md', 'licenses', 'node_modules/@notakit/vue/licenses', 'node_modules/@notakit/audio/licenses']) {
  cpSync(file, join('dist', file.split('/').pop()), { recursive: true })
}
const engine = 'node_modules/@notakit/polyphone/'
cpSync(engine + 'licenses', 'dist/licenses/polyphone', { recursive: true })
for (const file of ['native', 'README.md', 'index.ts', 'polyphone-worker.js']) {
  cpSync(engine + file, join('dist/licenses/polyphone/source', file), { recursive: true })
}
for (const pkg of ['@breezystack/lamejs', 'fflate']) {
  copyFileSync('node_modules/' + pkg + '/LICENSE', 'dist/licenses/' + pkg.split('/').pop() + '.txt')
}
const saxes = createRequire(import.meta.url).resolve('saxes')
const xmlchars = createRequire(saxes).resolve('xmlchars/package.json')
copyFileSync(join(dirname(xmlchars), 'LICENSE'), 'dist/licenses/xmlchars.txt')
