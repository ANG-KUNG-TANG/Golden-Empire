import { createServer } from 'vite'
import { chromium } from '@playwright/test'
const server = await createServer({
  configFile: false,
  publicDir: 'apps/web/public',
  server: { host: '127.0.0.1', port: 5192, hmr: false },
  optimizeDeps: { entries: ['tests/performance/scene.mjs'] },
})
await server.listen()
let browser
try {
  browser = await chromium.launch({
    executablePath: process.env.CHROMIUM_PATH || undefined,
    args: process.env.SOFTWARE_GPU
      ? ['--enable-unsafe-swiftshader', '--use-gl=angle', '--use-angle=swiftshader']
      : [],
  })
  const page = await browser.newPage()
  await page.route('**/fixture.html', (route) =>
    route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
  )
  await page.goto(`${server.resolvedUrls.local[0]}fixture.html`)
  const result = await page.evaluate(async () => {
    const { benchmark } = await import('/tests/performance/scene.mjs')
    return benchmark()
  })
  console.log(JSON.stringify({ chromium: browser.version(), ...result }, null, 2))
} finally {
  await browser?.close()
  await server.close()
}
