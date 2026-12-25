# Progress — Signal Express Portfolio

## Status
- **Current Milestone:** UI/UX Polish R2 — Complete (`R2-P1P2` + 5-width automated verification done on `ui/r2-polish`)
- **Active Branch:** `ui/r2-polish` (branched from tag `pre-ui-r2` @ `76cec61`)
- **Last Completed Task ID:** `R2-P1P2` (Type floor `>= 12px`, semantic surfaces/temp/card variants, portaled Architecture modal with `blur(10px)` + scroll lock + `VIEW_W=1080` + `12px` SVG floor, Control Cabin separation & `'act-3'` HUD ID fix, collapsed Concourse summary cards, full-width responsive Gallery, integrated obsidian/gold Epilogue & Footer with `6.68:1` placeholders, clipped mobile Workshop overflow, 5-width CDP verification in `scripts/verify-ui-overlap.mjs`)
- **Next Task ID:** Owner review & optional merge (NOTE: do not push `ui/r2-polish` to `main` without considering Vercel GitHub auto-build lacking gitignored `assets/generated/` cutouts; Home Base remains at `pre-ui-r2` per owner override)

## Source of Truth Verified
- `/requirements.md`
- `/design.md`
- `/TASK.md`
- `/LAUNCH-CHECKLIST.md`
- `/content/story.md`
- `/content/navigator-kb.json`

## Decisions Made
- Initialized Git repository with `main` branch (`origin` at `https://github.com/rakshittrivedi/portfolio.git`).
- Pinned `typescript` to `~6.0.3` to satisfy `@typescript-eslint/parser@^8.74.0` peer dependency (`<6.1.0`), with `strict: true` and `noUncheckedIndexedAccess: true`.
- Used `eslint` (`^10.16.0`) with `@eslint/eslintrc` `FlatCompat` loading `.eslintrc.json` so both `.eslintrc.json` and modern ESLint CLI work with zero vulnerabilities.
- Added `vitest` (`^5.1.2`) and `@types/node` to support unit tests at every task as required by the verification protocol.
- Enabled `resolveJsonModule: true` in `tsconfig.json` for typed JSON imports in tests and content modules.
- Self-hosted Bebas Neue, DM Sans (variable normal + italic), and JetBrains Mono (variable) Latin/Latin-Ext `.woff2` fonts in `src/fonts/` with family names matching `design.md § 2` tokens (`'Bebas Neue'`, `'DM Sans'`, `'JetBrains Mono'`).
- Configured `vite.config.ts` (`contentPipelinePlugin`) to validate `story.md`, `navigator-kb.json`, and `architectures/*.json` at build start, copy `content/` into `dist/content/`, and split `gsap` into its own chunk (`0.61 kB` gzipped app shell vs `53.22 kB` gzipped GSAP).
- Exported typed design token constants (`src/lib/tokens.ts`) verified in 1:1 parity with `src/styles/tokens.css`, plus `100dvh` mobile viewport sizing and `ScrollTrigger.config({ ignoreMobileResize: true })`.
- In `scripts/build-photos.mjs`, if `assets/events/` is absent (e.g., CI), the script exits 0 and preserves committed `public/events/` and `public/events.json`.
- Built M2 Loader (`src/components/Loader/Loader.ts`), parallax controller (`src/lib/parallax.ts`), Home Base Billboard (`src/components/Billboard/Billboard.ts`), and Prologue scene (`src/scenes/prologue.ts`) with first-element skip link (`a.skip-link` -> `#main-content`).

- Built M3 Transit Engine & HUD (`src/components/TransitEngine/` sky, silhouettes, pulse, paintFlood, particles, Narration, window; `src/components/HUD/HUD.ts`; `src/data/stations.ts`; `src/scenes/act1.ts`), wired after `"boarded"` alongside Prologue.
- Built M4 Workshop (`src/components/Workshop/` room background + grain + entry narration, 6 hotspots with monochrome SVG icons, 2 non-interactive shelf plaques, camera push/pull, accessible dialog panel with Tab focus trap and Escape close), wired after Act I in `src/main.ts`.
- Completed R2 UI/UX Polish (`ui/r2-polish`): reverted Home Base (`Billboard.ts`/`billboard.css`) back to `pre-ui-r2` per owner preference (`b009703`); fixed `HUD.ts` section ID (`'control-room'` -> `'act-3'`), widened `ArchDiagram.ts` (`VIEW_W=1080`, `NODE_W=152`, `svgMinFs: 12`), portaled `.workshop-dimmer` & `.arch-panel` to `document.body` with scroll lock and `backdrop-filter: blur(10px)` (vendor prefix ordered before standard rule so LightningCSS keeps both), clipped `.workshop` overflow below `900px` and `.workshop-hotspot__aura` inside cards, compacted Epilogue/Footer to fit `1280x720` cleanly, and verified zero horizontal overflow across `390/768/1280/1440/1920` and zero resting overlaps at `390` and `1280` (`qa/after-r2/audit-after-r2.json`).

## Open Blockers & Missing Assets
1. **RESOLVED (`autograph`):** Seed `1` autograph locked and generated in `assets/autograph.svg` and `assets/autograph-stroke.svg` (`design.md § 11.5`); `Loader.ts` updated to animate `.autograph-mask-path` strokes cleanly.
2. **ASSET ISSUE (M1-T08 / M9-T01):** In `assets/events/`, `Techmanthan 2026` matches `/^(.+?)\s+(\d{4})$/` and was built into `public/events/techmanthan-2026/` + `public/events.json`; `hackx3.0`, `hackx4.0`, and `startup talks` do not end with a 4-digit year and are skipped until renamed with their year.
3. **ASSET STATUS:** `assets/source/people/sunglasses.png` and `assets/source/people/open-face.png` are present. `ambient.mp3` is absent (optional; path differs between `design.md § 1` (`assets/source/sound/ambient.mp3`) and `TASK.md` M11-T04 (`assets/sound/ambient.mp3`)).
4. **ENV NOTE:** Standard sandbox `run_command` returns `Access is denied` on `d:\portfolio`; commands on the workspace require `BypassSandbox: true`.
5. **VERIFICATION NOTE (Browser / Lighthouse / Vercel):**
   - Headless Chromium CDP screenshots (`390x844`, `768x1024`, `1280x800`, `1920x1080`), reduced-motion check, and Lighthouse mobile audit ran against `vite preview` in M3 (`Chrome DevTools` MCP `DevToolsActivePort` itself remains disabled).
   - `vercel` CLI is not installed/linked locally; `vercel.json` headers are verified via unit test.
6. **TO CONFIRM (tracked in `LAUNCH-CHECKLIST.md`):** `C-01` through `C-12` and `D-01` through `D-06` (Stock Return Predictor model/features/backtesting, LendIQ NLP extraction fields/output, UrbanIQ scoring factors/weights/data, Geo AI input/mapping method, Control Room lever confirmation, Concourse 4th stall content, Navigator chips, Story narration approval).
