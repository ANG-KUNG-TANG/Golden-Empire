# Foundation verification

Local run on 17 December 2026. The test environment used Linux x86-64, Node.js 24.24.0, npm 11.21.3, Rust 1.88.0, wasm-bindgen 0.2.105, Blender 4.3.2 and headless Chromium 141.0.7390.37. Results apply to the development build 0.1.0.

## Functional evidence

| Area | Result | Coverage |
| --- | --- | --- |
| Rust | 5 passed | Single commit, deterministic replay, invalid transitions, overflow and malformed input |
| Vitest | 12 passed | Wasm adapter round trip, stale and unknown missions, malformed payloads, settings, baseline data and invalid content |
| Playwright | 6 passed | Wasm MIME and retry, briefing and general sheet, kit swaps, sword clip and idle, resize, reduced motion, preference reload, GLB retry, context loss, unavailable WebGL2 and blocked IndexedDB |
| Assets | 6 inventory entries verified | Four GLBs checked with glTF Validator, zero errors and warnings. Required bones, clips, weapon attachment, sizes and SHA-256 hashes checked. Two existing illustrations remain subject to review. |
| Local tooling | Passed | Rust formatting and compilation, Prettier, Biome, TypeScript, Vite production build and development server |
| Standalone HTML | Passed | Opened from disk in offline Chromium, opened B01, attached W01 and played the practice swing. No HTTP requests. |
| Manual layout review | Checked | 1366 × 820 desktop and 390 × 844 phone-width browser. A separate 360 px test checks horizontal overflow. |

Run `npm run verify` with Chromium installed and `cargo test --workspace --locked` for the Rust cases. The production build uses a separate 3D bundle loaded when the armory opens. The standard shell includes about 68 kB of gzipped JavaScript and 46 kB of gzipped Wasm, excluding styles, local fonts and artwork. The four GLBs total 272,992 bytes. The offline HTML intentionally embeds all resources.

## QA-PERF-01 technical sample

Run `npm run benchmark` for the local Chromium fixture or `SOFTWARE_GPU=1 npm run benchmark` to request software rendering on macOS or Linux. The scene uses 144 instanced hexes, 20 independent animated practice rigs and their three interchangeable weapon types. The camera is orthographic, the render surface is 960 × 540 and antialiasing is off. Measurements use requestAnimationFrame timestamps after 20 warmup frames. The 90-sample run measures frame pacing rather than GPU execution time.

| Metric | Local SwiftShader run | Proposed budget |
| --- | ---: | ---: |
| Mean frame rate | 60.0 FPS | 60 desktop / 30 low tier |
| p95 frame interval | 16.8 ms | ≤16.7 desktop / ≤33.3 low tier |
| Draw calls | 141 | ≤150 |
| Rendered triangles | 49,744 | Observe |
| Practice rig | 232,128 bytes | Hero GLB ≤3 MB |

The draw-call count is within budget. The p95 sample narrowly exceeds the proposed desktop threshold. This headless run uses a software renderer and a simplified test scene. Real devices, sustained memory behavior over repeated transitions, battle effects, final character assets, Safari and Firefox remain unverified. Repeat on identified hardware before choosing the battlefield renderer. No hosted CI or Vercel preview was run.
