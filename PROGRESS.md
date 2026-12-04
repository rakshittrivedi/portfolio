# Progress — Signal Express Portfolio

## Status
- **Current Milestone:** M0 — Repo, Tooling, CI, Vercel, Worker Scaffold, Security Headers (Not started — awaiting "go")
- **Active Branch:** `main` / `m0-...` (pending `git init` and GitHub remote setup)
- **Last Completed Task ID:** None
- **Next Task ID:** `M0-T01` (Initialise Vite + TypeScript project)

## Source of Truth Verified
- `/requirements.md`
- `/design.md`
- `/TASK.md`
- `/LAUNCH-CHECKLIST.md`
- `/content/story.md`
- `/content/navigator-kb.json`

## Decisions Made
- None yet. All locked design decisions in `design.md` (palette tokens, typography, motion scale, scroll timeline, architecture, security constraints) are preserved as specified.

## Open Blockers & Missing Assets
1. **BLOCKER (M2-T01):** `APPENDIX A` containing the 3 verbatim `<path>` elements for `assets/autograph.svg` is referenced in `requirements.md` (A4), `design.md` (§ 1), and `TASK.md` (M2-T01), but is not present in any file in the workspace.
2. **BLOCKER (M0 / Milestone end):** `d:\portfolio` is not yet initialized as a Git repository and has no GitHub remote configured for milestone branches (`m0-...`) and pushes.
3. **ASSET ISSUE (M1-T08 / M9-T01):** In `assets/events/`, `Techmanthan 2026` matches `/^(.+?)\s+(\d{4})$/`, whereas `hackx3.0`, `hackx4.0`, and `startup talks` do not end with a 4-digit year and will not parse with the specified regex unless renamed or handled.
4. **ASSET STATUS:** `assets/source/people/sunglasses.png` and `assets/source/people/open-face.png` are present. `ambient.mp3` is absent (optional; path differs between `design.md § 1` (`assets/source/sound/ambient.mp3`) and `TASK.md` M11-T04 (`assets/sound/ambient.mp3`)).
5. **ENV NOTE:** Standard sandbox `run_command` returned `Access is denied` on `d:\portfolio`; commands on the workspace currently require `BypassSandbox: true` unless workspace NTFS/sandbox permissions are updated.
6. **TO CONFIRM (tracked in `LAUNCH-CHECKLIST.md`):** `C-01` through `C-12` and `D-01` through `D-06` (Stock Return Predictor model/features/backtesting, LendIQ NLP extraction fields/output, UrbanIQ scoring factors/weights/data, Geo AI input/mapping method, Control Room lever confirmation, Concourse 4th stall content, Navigator chips, Story narration approval).
