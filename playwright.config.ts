import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/browser',
  use: { channel: 'chrome', baseURL: 'http://127.0.0.1:4182', viewport: { width: 1280, height: 900 } },
  webServer: {
    command: 'pnpm preview --host 127.0.0.1 --port 4182 --strictPort',
    url: 'http://127.0.0.1:4182',
  },
})
