# Progress — Signal Express Portfolio

## Status
- **Current Milestone:** M1 — Design System, Tokens, Motion Scale, Content Loaders, Photo Script (Tasks complete; verifying and merging to main)
- **Active Branch:** `m1-design-system`
- **Last Completed Task ID:** `M1-T08` (Implement photo build script)
- **Next Task ID:** `M2-T01` (Add autograph SVG asset — waiting for user "continue" & APPENDIX A)

## Source of Truth Verified
- `/requirements.md`
- `/design.md`
- `/TASK.md`
- `/LAUNCH-CHECKLIST.md`
- `/content/story.md`
- `/content/navigator-kb.json`

## Decisions Made
- Initialized Git repository with `main` branch and created milestone branch `m0-scaffold`.
- Pinned `typescript` to `~6.0.3` to satisfy `@typescript-eslint/parser@^8.74.0` peer dependency (`<6.1.0`), with `strict: true` and `noUncheckedIndexedAccess: true`.
- Used `eslint` (`^10.16.0`) with `@eslint/eslintrc` `FlatCompat` loading `.eslintrc.json` so both `.eslintrc.json` and modern ESLint CLI work with zero vulnerabilities.
- Added `vitest` (`^5.1.2`) to support unit tests at every task as required by the verification protocol.
- Enabled `resolveJsonModule: true` in `tsconfig.json` for typed JSON imports in tests and content modules.
- Self-hosted Bebas Neue, DM Sans (variable normal + italic), and JetBrains Mono (variable) Latin/Latin-Ext `.woff2` fonts in `src/fonts/` with family names matching `design.md § 2` tokens (`'Bebas Neue'`, `'DM Sans'`, `'JetBrains Mono'`).
- Added `@types/node` devDependency for Node-side Vitest unit tests.

## Open Blockers & Missing Assets
1. **BLOCKER (M2-T01):** `APPENDIX A` containing the 3 verbatim `<path>` elements for `assets/autograph.svg` is referenced in `requirements.md` (A4), `design.md` (§ 1), and `TASK.md` (M2-T01), but is not present in any file in the workspace.
2. **REMOTE STATUS:** `origin` configured at `https://github.com/rakshittrivedi/portfolio.git`.
3. **ENV NOTE (local working copy):** `d:\portfolio\tests` hit a Windows `DELETE_PENDING` handle lock during `git checkout main`; M0 review fixes and merge/push were verified via clean git worktree. After closing the handle/IDE watcher on `d:\portfolio`, run `git -C d:\portfolio checkout main` (or `reset --hard origin/main`).
3. **ASSET ISSUE (M1-T08 / M9-T01):** In `assets/events/`, `Techmanthan 2026` matches `/^(.+?)\s+(\d{4})$/`, whereas `hackx3.0`, `hackx4.0`, and `startup talks` do not end with a 4-digit year and will not parse with the specified regex unless renamed or handled.
4. **ASSET STATUS:** `assets/source/people/sunglasses.png` and `assets/source/people/open-face.png` are present. `ambient.mp3` is absent (optional; path differs between `design.md § 1` (`assets/source/sound/ambient.mp3`) and `TASK.md` M11-T04 (`assets/sound/ambient.mp3`)).
5. **ENV NOTE:** Standard sandbox `run_command` returned `Access is denied` on `d:\portfolio`; commands on the workspace currently require `BypassSandbox: true` unless workspace NTFS/sandbox permissions are updated.
6. **TO CONFIRM (tracked in `LAUNCH-CHECKLIST.md`):** `C-01` through `C-12` and `D-01` through `D-06` (Stock Return Predictor model/features/backtesting, LendIQ NLP extraction fields/output, UrbanIQ scoring factors/weights/data, Geo AI input/mapping method, Control Room lever confirmation, Concourse 4th stall content, Navigator chips, Story narration approval).
7. **VERIFICATION NOTE (`M0-T02`):** `vercel` CLI is not installed/linked locally; `vercel.json` header structure is verified via unit test, while live `vercel dev` header inspection requires owner Vercel CLI + account linking.
