import { readFileSync } from 'node:fs'
import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import { studioPwa } from './pwa/build'

const { version } = JSON.parse(readFileSync('package.json', 'utf8'))

export default defineConfig({
  define: { 'import.meta.env.VITE_NOTA_VERSION': JSON.stringify(version) },
  optimizeDeps: { exclude: ['@notakit/polyphone'] },
  worker: { format: 'es', rollupOptions: { output: { entryFileNames: 'workers/[name]-[hash].js' } } },
  plugins: [vue(), studioPwa()],
})
