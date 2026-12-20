import { createHash } from 'node:crypto'
import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { normalizePath, type Plugin } from 'vite'

const root = new URL('../', import.meta.url)
const entry = normalizePath(fileURLToPath(new URL('index.html', root)))

export function studioPwa(): Plugin {
  return {
    name: 'nota-studio-pwa',
    apply: 'build',
    generateBundle: {
      order: 'post',
      handler(_, bundle) {
        const page = Object.values(bundle).find(item => item.type === 'chunk' && item.facadeModuleId === entry)
        if (!page) throw Error('找不到 Nota 入口')

        // 从 Nota 入口追踪静态和按需加载的依赖。
        const files = new Set<string>()
        const optional = new Set(Object.keys(bundle).filter(name => name.startsWith('workers/polyphone-worker-')))
        function include(name: string) {
          if (files.has(name)) return
          const item = bundle[name]
          if (!item) throw Error('找不到 Nota 离线资源 ' + name)
          if (item.type === 'chunk' && item.facadeModuleId?.endsWith('/@notakit/polyphone/index.js')) {
            optional.add(name)
            item.viteMetadata?.importedAssets.forEach(asset => optional.add(asset))
            return
          }
          files.add(name)
          if (item.type === 'asset') return
          item.imports.forEach(include)
          item.dynamicImports.forEach(include)
          item.viteMetadata?.importedCss.forEach(include)
          item.viteMetadata?.importedAssets.forEach(include)
        }
        include('index.html')
        include(page.fileName)

        const worker = readFileSync(new URL('pwa/worker.js', root), 'utf8')
        const hash = createHash('sha256').update(worker)
        for (const name of ['manifest.webmanifest', 'pwa/icon.svg', 'pwa/icon-192.png', 'pwa/icon-512.png']) {
          const source = readFileSync(new URL(name, root))
          const fileName = name
          this.emitFile({ type: 'asset', fileName, source })
          files.add(fileName)
          hash.update(source)
        }
        const paths = [...files].sort()
        const html = bundle['index.html']
        if (html.type !== 'asset') throw Error('找不到 Nota 入口页面')
        const assets = JSON.stringify(paths)
        const sounds = JSON.stringify([...optional].sort())
        const revision = hash.update(html.source).update(assets).update(sounds).digest('hex').slice(0, 16)
        this.emitFile({
          type: 'asset', fileName: 'sw.js',
          source: `const revision = '${revision}'\nconst assets = ${assets}\nconst sounds = ${sounds}\n${worker}`,
        })
      },
    },
  }
}
