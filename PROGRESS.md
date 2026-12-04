# Progress — Signal Express Portfolio

## Status
- **Current Milestone:** M0 — Repo, Tooling, CI, Vercel, Worker Scaffold, Security Headers (Tasks complete; awaiting merge/push & owner sign-off)
- **Active Branch:** `m0-scaffold`
- **Last Completed Task ID:** `M0-T05` (Add rate-limit stub to Worker)
- **Next Task ID:** `M1-T01` (Add self-hosted fonts — waiting for user "continue")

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

## Open Blockers & Missing Assets
1. **BLOCKER (M2-T01):** `APPENDIX A` containing the 3 verbatim `<path>` elements for `assets/autograph.svg` is referenced in `requirements.md` (A4), `design.md` (§ 1), and `TASK.md` (M2-T01), but is not present in any file in the workspace.
2. **BLOCKER (Milestone end push):** No GitHub remote (`origin`) is configured yet on the repository for pushing `main` / `m0-scaffold`.
3. **ASSET ISSUE (M1-T08 / M9-T01):** In `assets/events/`, `Techmanthan 2026` matches `/^(.+?)\s+(\d{4})$/`, whereas `hackx3.0`, `hackx4.0`, and `startup talks` do not end with a 4-digit year and will not parse with the specified regex unless renamed or handled.
4. **ASSET STATUS:** `assets/source/people/sunglasses.png` and `assets/source/people/open-face.png` are present. `ambient.mp3` is absent (optional; path differs between `design.md § 1` (`assets/source/sound/ambient.mp3`) and `TASK.md` M11-T04 (`assets/sound/ambient.mp3`)).
5. **ENV NOTE:** Standard sandbox `run_command` returned `Access is denied` on `d:\portfolio`; commands on the workspace currently require `BypassSandbox: true` unless workspace NTFS/sandbox permissions are updated.
6. **TO CONFIRM (tracked in `LAUNCH-CHECKLIST.md`):** `C-01` through `C-12` and `D-01` through `D-06` (Stock Return Predictor model/features/backtesting, LendIQ NLP extraction fields/output, UrbanIQ scoring factors/weights/data, Geo AI input/mapping method, Control Room lever confirmation, Concourse 4th stall content, Navigator chips, Story narration approval).
7. **VERIFICATION NOTE (`M0-T02`):** `vercel` CLI is not installed/linked locally; `vercel.json` header structure is verified via unit test, while live `vercel dev` header inspection requires owner Vercel CLI + account linking.
