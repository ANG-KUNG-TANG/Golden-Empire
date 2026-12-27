import { defineConfig } from '@playwright/test'

export default defineConfig({
  testDir: 'tests/browser',
  workers: 1,
  use: {
    baseURL: 'http://127.0.0.1:4173',
    launchOptions: {
      executablePath: process.env.CHROMIUM_PATH || undefined,
      // Keep WebGL available for the training models and let Chromium choose
      // its normal 2D compositor for the painted battlefields.
      args: ['--enable-unsafe-swiftshader', '--use-angle=swiftshader-webgl'],
    },
  },
  webServer: {
    command: 'npm run preview -- --host 127.0.0.1 --port 4173 --strictPort',
    url: 'http://127.0.0.1:4173',
    reuseExistingServer: false,
  },
})
