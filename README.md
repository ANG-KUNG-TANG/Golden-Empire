# Golden Empires · Chronicles of Myanmar

A turn-based strategy game set in Myanmar and neighboring kingdoms. Command armies on hex maps, defend supply routes and negotiate settlements across three campaigns.

![Bagan and Konbaung campaign artwork](apps/web/public/assets/art/dynasties.webp)

## Quick start

Use Node.js 24 and run these commands from the folder containing this README.

```sh
npm ci
npm run dev
```

Open the address printed by Vite. The campaign home offers Bayinnaung’s story and a **Companion campaigns** link. Progress stays in your browser.

**Upgrading from P9 or earlier?** Open the outer repository folder in VS Code. The game now runs directly from that folder. See the [migration guide](docs/P9_1.md) before applying older patches.

[Project layout](#where-to-work) · [Testing and builds](#verify-or-build) · [Deployment](#static-preview) · [MIT license](LICENSE)

## V1 · Companion campaigns · 0.9.0

[Choose a campaign](http://localhost:5173/?campaign=companions) · [Chapter guide and rules](docs/P9.md)

Play six chapters as Anawrahta or seven as Alaungpaya. Both kings are available immediately from **Companion campaigns**. Each has a private treasury and a separate local journal. A04 is optional. The full story catalogue contains 41 missions including A04, alongside the tactical levels.

### Act VI · The Burden of Empire

[Play the Act VI story](http://localhost:5173/?act=6) · [Mission guide and save rules](docs/P8.md)

Finish B23 and select **Continue to Act VI** to complete Bayinnaung’s 28-mission campaign. The preview link starts B24 with its own save. Secure a rice route, defend two garrisons, pass three reforms, withdraw through the western pass and protect the succession. The royal chronicle explains the five factors behind your ending.

### Tactical battles · The roads we leave behind

[Play B10](http://localhost:5173/?field=B10) · [Orders, routes and verification](docs/P7_8.md) · [Resume a P7.7 save](http://localhost:5173/?classic=1&field=B10)

Open **Battle levels**, then select the battlefield title to browse six acts, 42 tactical chapters and 253 playable levels. Both armies buy reinforcements, breach defensive lines and fight for mission objectives. In B10 take the main bridge or feed the convoy at D2 and escort it across the ford. The tactical saves are separate from the existing story campaign.

### Previous campaigns

[Play Act VI](http://localhost:5173/?field=B39) · [P7.7 field guide and save compatibility](docs/P7_7.md)

Open **Campaign → Choose act → Open Act VI** or select the battlefield name in combat. Capture the marked camp and town in B39. Keep a legion on the stores while the rest cross the river. The new tactical act has seven battles with seven levels each. Use the separate Act VI story button for the B24–B28 campaign.

[Open the 3D battlefield](http://localhost:5173/?field=B04) · [Mac installation and 3D controls](docs/P7_5.md)

Story and tactical battles use articulated 3D soldiers, riders, elephants, cannon crews, warships and supply carts on the painted maps. Use **+** for a closer view. **3D** switches between animated models and painted units without restarting the level. Browser support for WebGL2 is required for the models. The illustrated view is available offline and on devices without 3D support.

[Try a direct attack in Act I](http://localhost:5173/?field=B04) · [Mac installation and controls](docs/P7_4.md)

On a fresh B04 level 1, choose Min Htet at **D5** and click the spearmen at **G3**. He moves to E5, aims and fires in one order. A target already within range needs no movement. Hold Shift while clicking to preview an individual step.

Acts I–IV have new regional campaign art, terrain, formations and tactical layouts. A battle already underway keeps its previous layout. Choose **Orders and rules → Restart** only to start that level over on the new map.

[Play the Siege of Ayutthaya](http://localhost:5173/?act=5&field=B23) or choose **Battle levels** in the campaign. Select the battlefield title to explore seven battles in each of six acts. The 42 tactical battles contain 253 expanding levels with different defenses, ranges and turn limits. Choose the crown to assign a general to an existing legion. Use **Recruit** at a base to raise troops or build warships. The original story and its saves are still available.

[Mac installation, first-turn guide and historical sources](docs/P7_2.md) · [Interactive battle rules](http://localhost:5173/?rules=1) · **Armory → Painted roster**

**Act V · The War of the White Elephants** adds B18–B23. Choose your terms at court, escort families to the ferry and take the capital with matchlocks and artillery. Continue the main campaign after B17 or [start at B18 with a separate save](http://localhost:5173/?act=5). See [P7 installation, combat rules and walkthrough](docs/P7.md).

**Act IV · Beyond the Mountains** adds the eastern pass, Chiang Mai, a two-court negotiation and the border defense. Continue after B13 or [start the Act IV preview](http://localhost:5173/?act=4) with a separate save. Open **Armory → Elephants → Test charge** to see the 3D training model. See [P6 installation, rules and walkthrough](docs/P6.md).

Select **Campaign → Choose act** to open an earned act or try a separate Act II, III, IV, V or VI preview. **Generals** shows the active commander. **Troops** lets you compare formations and equipment. **Field Guide** lets you try routes, fort defenses and council choices without altering your save. See [P5.1 installation and checks](docs/P5_1.md).

The Northern Kingdoms adds B10–B13. [Start Act III](http://localhost:5173/?act=3) using the default development port, or continue the main campaign after B09. The shortcut has a separate save. See [Phase 5 setup and walkthrough](docs/P5.md) for ZIP installation, code locations and a tested route through all four missions.

Act II adds B05–B09, a campaign map, commander training, cavalry, equipment, recruitment, a ledger and level 2 upgrades. Finish B04 in the main campaign or [start directly at Act II](http://localhost:5173/?act=2) on the default development port. This shortcut has its own save. See [the Act II guide](docs/P4.md) for walkthroughs, design choices and ZIP installation.

All four Act I missions are playable. Select Campaign map to see the next mission, read the codex or replay cleared encounters. See [Act I rules and walkthrough](docs/P3.md). The B02 standalone preview uses a separate save with B01 already completed.

B01 is playable. Select Mission briefing, then Begin mission. Move Bayinnaung once and escort your cart to the flag at I3 by turn eight. Select a blue unit, choose a dotted tile and confirm the action. After moving, infantry can strike an adjacent enemy. End turn lets both raiders act. The cart cannot attack. See [P2 development notes](docs/P2.md) for rules and tests.

## Run the project

Use Node.js 24.24.0 with npm. The repository includes the compiled WebAssembly bindings and models. You can run the web app without a Rust or Blender installation.

1. Open the **Golden-Empire** repository root in VS Code.
2. In its terminal, run the two commands below. Install dependencies once. The initial install needs internet access.
3. Open the local URL printed by Vite, normally [http://localhost:5173](http://localhost:5173). Stop the development server with Ctrl+C.

```sh
npm ci
npm run dev
```

Choose **Mission briefing** to see both objectives. Close with Escape. Select **View general** for the starting attributes. In **Armory**, select Infantry, drag the figure, zoom and choose **Test swing**. Switch to Spearmen or Archers to compare stats and the attachments. Settings lets you reduce motion or use an illustration. The browser also saves the mission after each accepted order. Use Resume mission and Continue battle to return.

Open [the battle directly](http://localhost:5173/#battle) on the default Vite port. To see the first clash, choose E3 with Bayinnaung selected, confirm the move and end your turn. For an escort victory, follow the route in [P2](docs/P2.md#optional-walkthrough).

Run `npm run standalone` for portable files. Open `dist/Golden_Empires_P7_2_Siege.html` for the wide battlefields. Open `dist/Golden_Empires_P7_B18.html` to begin Act V. Open `dist/Golden_Empires_P6_B14.html` to begin Act IV. Open `dist/Golden_Empires_P5_B10.html` to begin Act III. Open `dist/Golden_Empires_P4_B05.html` to begin Act II. Open `dist/Golden_Empires_P2_Battle.html` directly in Chrome for the battlefield or `dist/Golden_Empires_V1_Preview.html` for the campaign. These include all art, fonts, code and Wasm. Saves depend on browser storage and may be separate for different local files and origins.

## Where to work

| Path | Responsibility | Start here |
| --- | --- | --- |
| `apps/web/src` | React entry point, navigation and current snapshot | [App.tsx](apps/web/src/App.tsx) |
| `apps/web/src/features` | Campaign, general, armory and battlefield screens | [Campaign.tsx](apps/web/src/features/campaign/Campaign.tsx) |
| `apps/web/src/features/battle` | Presentation queue, map camera and articulated formations | [Battlefield.tsx](apps/web/src/features/battle/Battlefield.tsx) |
| `apps/web/src/adapters/wasm` | Only TypeScript entry point to Rust | [index.ts](apps/web/src/adapters/wasm/index.ts) |
| `apps/web/src/rendering` | GLB loading, cleanup, camera and motion | [Viewer.tsx](apps/web/src/rendering/scene/Viewer.tsx) |
| `apps/web/src/state/ui` and `styles` | Shared UI and responsive styling | [Dialog.tsx](apps/web/src/state/ui/Dialog.tsx) |
| `apps/web/src/persistence` | Display preferences and battle save recovery | [preferences.ts](apps/web/src/persistence/preferences.ts) |
| `crates/game-core` | Pure Rust state, validation, commands and events | [lib.rs](crates/game-core/src/lib.rs) |
| `crates/game-wasm` | Bounded JSON input and binding exports | [lib.rs](crates/game-wasm/src/lib.rs) |
| `content` | Authored records, schema and generated asset inventory | [B01.json](content/campaigns/B01.json) |
| `assets/source` | Editable Blender generator | [build_kits.py](assets/source/build_kits.py) |
| `apps/web/public/assets` | Browser-ready art and four GLB files | [Manifest](content/manifest.json) |
| `scripts` | Compile, validate, package and measure | [validate.mjs](scripts/validate.mjs) |
| `tests` | Integration tests, browser cases and performance fixture | [Browser tests](tests/browser/foundation.spec.ts) |
| `.github/workflows` | Clean build and test workflow | [verify.yml](.github/workflows/verify.yml) |
| `docs` | Scope, decisions, backlog, test evidence | [V1 plan](docs/V1.md) |

Read the [architecture notes](docs/decisions/001-foundation.md) before changing a command, content ID or socket. The [verification report](docs/verification.md) records the initial test environment and limits.

## Work on the Rust engine

Install Rust through rustup. On an Apple Silicon Mac, use a native ARM64 terminal. If the linker is missing, install the Xcode command line tools with `xcode-select --install`. Run from the repository root. The pinned toolchain selects Rust 1.88.0 and the browser target.

```sh
rustup show
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.105 --locked
cargo fmt --all --check
cargo test --workspace --locked
npm run wasm
```

Rebuild Wasm after editing Rust, Cargo inputs, B01, the campaign board list or restoration catalog. The bindings and input fingerprint under `apps/web/src/adapters/wasm/generated` are generated together. Commit them together. The browser build checks input freshness, and CI recompiles from source. Use `cargo fmt --all` to format Rust.

## Verify or build

| Command | What it checks or produces |
| --- | --- |
| `npm run validate` | Input fingerprint, schemas, IDs, GLBs, hashes, clips and attachment points |
| `npm run format` | Prettier formatting of authored web code, tests, scripts and content |
| `npm run lint` | Biome code and accessibility checks |
| `npm test` | Vitest against real Wasm, preferences and content |
| `npm run build` | Validation, TypeScript checks and production files in `apps/web/dist` |
| `npm run preview` | Local server for a previously built production bundle |
| `npx playwright install chromium --only-shell` | One-time Chromium setup for browser checks |
| `npm run verify` | Format check, lint, Vitest, build and Playwright in order |
| `npm run benchmark` | Local 12 × 12 scene with 20 practice figures |
| `npm run test:rust` | Core and binding tests, requires Rust |

On Linux CI, use `npx playwright install --with-deps chromium --only-shell`. If a compatible Chromium is already installed you can set `CHROMIUM_PATH` to its executable. The site uses local files only. There is no API server, database, login, secret or cloud account to configure.

## Rebuild the visual fixtures

Only run these steps after editing the practice figure or gear. Use Blender 4.3.2 on your PATH. On macOS the Blender executable is typically inside the app bundle under `Contents/MacOS/Blender`.

```sh
blender --background --factory-startup --python-exit-code 1 --python assets/source/build_kits.py
npm run manifest
npm run validate
```

Review the binary and manifest changes before committing. Keep the source generator outside the public assets directory. The illustrations and practice kits are development references pending art and historical review. Project and dependency notices are in `LICENSE` and `apps/web/public/NOTICES.txt`.

## Static preview

Set the Vercel Root Directory to the repository root (leave the override empty). The root vercel.json supplies the build settings. It installs from the lockfile and builds `apps/web/dist`. GitHub Actions is configured to upload the tested static artifact. Publishing is a separate step. This package has no linked Vercel project or deployment credentials.
