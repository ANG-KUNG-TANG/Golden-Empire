// Produce a portable local preview. The normal site keeps models and Three lazy.
import { resolve } from 'node:path'
import { build } from 'vite'
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs'
import assert from 'node:assert/strict'

const { output } = await build({
  root: 'apps/web',
  configFile: false,
  publicDir: false,
  build: {
    write: false,
    assetsInlineLimit: 2000000,
    cssCodeSplit: false,
    rollupOptions: { output: { inlineDynamicImports: true } },
  },
})
let html = output.find((file) => file.fileName === 'index.html').source
const css = output.find((file) => file.fileName.endsWith('.css')).source
let js = output.find((file) => file.type === 'chunk' && file.isEntry).code
const { assets } = JSON.parse(readFileSync('content/manifest.json'))
for (const { url } of assets) {
  const type = url.endsWith('.glb') ? 'model/gltf-binary' : 'image/webp'
  const bytes = readFileSync(`apps/web/public${url}`).toString('base64')
  assert.ok(js.includes(url), `Missing asset ${url}`)
  js = js.replaceAll(url, () => `data:${type};base64,${bytes}`)
}
assert.ok(js.includes('data:application/wasm'))
html = html
  .replace(/<link rel="stylesheet"[^>]+>/, () => `<style>${css}</style>`)
  .replace(
    /<script type="module"[^>]+><\/script>/,
    () => `<script type="module">${js.replace(/<\/script/gi, '<\\/script')}</script>`,
  )
const notices = readFileSync('apps/web/public/NOTICES.txt', 'utf8')
  .replaceAll('&', '&amp;')
  .replaceAll('<', '&lt;')
html = html.replace(
  '</body>',
  () => `<template id="licenses"><pre>${notices}</pre></template></body>`,
)
assert.ok(!html.includes('src="/assets/'))
mkdirSync('dist', { recursive: true })
writeFileSync('dist/Golden_Empires_V1_Preview.html', html)
writeFileSync(
  'dist/Golden_Empires_P7_7_Frontier.html',
  html.replace('<head>', '<head><meta name="field-start" content="B39">'),
)

writeFileSync(
  'dist/Golden_Empires_P2_Battle.html',
  html.replace('<head>', '<head><meta name="battle-preview" content="B01">'),
)

const checkpoint = JSON.stringify(
  JSON.parse(readFileSync('scripts/b02-checkpoint.json', 'utf8')),
).replaceAll('<', '\\u003c')
writeFileSync(
  'dist/Golden_Empires_P3_B02.html',
  html.replace(
    '<head>',
    () =>
      `<head><meta name="battle-preview" content="B02"><script type="application/json" id="act-checkpoint">${checkpoint}</script>`,
  ),
)
const actTwo = JSON.stringify(
  JSON.parse(readFileSync('scripts/b05-checkpoint.json', 'utf8')),
).replaceAll('<', '\\u003c')
writeFileSync(
  'dist/Golden_Empires_P4_B05.html',
  html.replace(
    '<head>',
    () => `<head><script type="application/json" id="restoration-checkpoint">${actTwo}</script>`,
  ),
)
const actThree = JSON.stringify(
  JSON.parse(readFileSync('scripts/b10-checkpoint.json', 'utf8')),
).replaceAll('<', '\\u003c')
writeFileSync(
  'dist/Golden_Empires_P5_B10.html',
  html.replace(
    '<head>',
    () => `<head><script type="application/json" id="north-checkpoint">${actThree}</script>`,
  ),
)

const actFour = JSON.stringify(
  JSON.parse(readFileSync('scripts/b14-checkpoint.json', 'utf8')),
).replaceAll('<', '\\u003c')
writeFileSync(
  'dist/Golden_Empires_P6_B14.html',
  html.replace(
    '<head>',
    () => `<head><script type="application/json" id="east-checkpoint">${actFour}</script>`,
  ),
)

const actFive = JSON.stringify(
  JSON.parse(readFileSync('scripts/b18-checkpoint.json', 'utf8')),
).replaceAll('<', '\\u003c')
writeFileSync(
  'dist/Golden_Empires_P7_B18.html',
  html.replace(
    '<head>',
    () => `<head><script type="application/json" id="south-checkpoint">${actFive}</script>`,
  ),
)
const fieldPreview = html.replace(
  '<head>',
  () =>
    `<head><meta name="field-start" content="B10"><script type="application/json" id="north-checkpoint">${actThree}</script>`,
)
writeFileSync('dist/Golden_Empires_P7_1_Battles.html', fieldPreview)
const siege = html.replace(
  '<head>',
  () =>
    `<head><meta name="field-start" content="B23"><script type="application/json" id="south-checkpoint">${actFive}</script>`,
)
writeFileSync('dist/Golden_Empires_P7_2_Siege.html', siege)
writeFileSync('dist/Golden_Empires_P7_3_Royal_Fields.html', fieldPreview)
writeFileSync(
  'dist/Golden_Empires_P7_4_Direct_Orders.html',
  html.replace('<head>', '<head><meta name="field-start" content="B04">'),
)
writeFileSync(
  'dist/Golden_Empires_P7_5_Living_Armies.html',
  html.replace('<head>', '<head><meta name="field-start" content="B04">'),
)
const rules = await build({
  root: 'apps/web',
  configFile: false,
  publicDir: false,
  build: {
    write: false,
    cssCodeSplit: false,
    assetsInlineLimit: 2000000,
    rollupOptions: {
      input: resolve('apps/web/src/battle-rules.tsx'),
      output: { inlineDynamicImports: true },
    },
  },
})
const styles = rules.output.find((file) => file.fileName.endsWith('.css')).source
const flow = rules.output.find((file) => file.type === 'chunk' && file.isEntry).code
writeFileSync(
  'dist/Golden_Empires_Battle_Rules.html',
  `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>How a battle unfolds · Golden Empires</title><style>${styles}</style></head>
<body><div id="root"></div><script type="module">${flow.replace(/<\/script/gi, '<\\/script')}</script><template id="licenses"><pre>${notices}</pre></template></body></html>`,
)
writeFileSync(
  'dist/Golden_Empires_P7_8_Roads.html',
  html.replace('<head>', '<head><meta name="field-start" content="B10">'),
)
const finalAct = JSON.stringify(
  JSON.parse(readFileSync('scripts/b24-checkpoint.json', 'utf8')),
).replaceAll('<', '\\u003c')
writeFileSync(
  'dist/Golden_Empires_P8_Legacy.html',
  html.replace(
    '<head>',
    () => `<head><script type="application/json" id="legacy-checkpoint">${finalAct}</script>`,
  ),
)
writeFileSync(
  'dist/Golden_Empires_P9.html',
  html.replace('<head>', '<head><meta name="companions-start" content="1">'),
)
writeFileSync(
  'dist/Wide_Fronts.html',
  html.replace('<head>', '<head><meta name="field-start" content="B46">'),
)
