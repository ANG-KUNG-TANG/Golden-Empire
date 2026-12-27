import { spawnSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs'

const dir = 'apps/web/src/adapters/wasm/generated'
const stamp = `${dir}/inputs.sha256`
const abi = '0.2.105'
const target = 'wasm32-unknown-unknown'
const run = (cmd, args, options = {}) => {
  const result = spawnSync(cmd, args, { stdio: 'inherit', ...options })
  if (result.error) throw result.error
  if (result.status !== 0) process.exit(result.status ?? 1)
  return result
}
const sources = [
  'Cargo.toml',
  'Cargo.lock',
  'rust-toolchain.toml',
  'content/campaigns/B01.json',
  'content/campaigns/B01-board.json',
  'content/campaigns/restoration.json',
  ...readdirSync('crates', { recursive: true })
    .filter((n) => n.endsWith('.rs') || n.endsWith('.toml'))
    .map((n) => `crates/${n.replaceAll('\\', '/')}`),
]
const hash = createHash('sha256')
for (const file of sources.sort())
  hash.update(file).update('\0').update(readFileSync(file)).update('\0')
const fingerprint = `${hash.digest('hex')}\n`
if (process.argv.includes('--build')) {
  const version = run('wasm-bindgen', ['--version'], {
    stdio: 'pipe',
    encoding: 'utf8',
  }).stdout.trim()
  if (version !== `wasm-bindgen ${abi}`)
    throw new Error(`Install wasm-bindgen-cli ${abi} as shown in README.md`)
  run('cargo', ['build', '--release', '--locked', '--target', target, '-p', 'game-wasm'])
  run('wasm-bindgen', [
    `${process.env.CARGO_TARGET_DIR || 'target'}/${target}/release/game_wasm.wasm`,
    '--target',
    'web',
    '--out-dir',
    dir,
  ])
  writeFileSync(stamp, fingerprint)
} else if (
  !existsSync(stamp) ||
  readFileSync(stamp, 'utf8') !== fingerprint ||
  !['game_wasm.js', 'game_wasm.d.ts', 'game_wasm_bg.wasm', 'game_wasm_bg.wasm.d.ts'].every((file) =>
    existsSync(`${dir}/${file}`),
  )
) {
  console.error('The Rust or B01 input changed. Rebuild the bindings with npm run wasm.')
  process.exit(1)
}
