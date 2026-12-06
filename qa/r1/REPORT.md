# R1 Visual Regression & Lighthouse Comparison Report

- **Branch:** `revision/r1-direction` (branched from tag `m4-baseline` @ `6dbcdeb`)
- **Feature Flag:** `VITE_REV=r1` (retained until owner approval; unset preserves M4 unchanged)
- **Typographic System:** `Barlow` (display) + `Newsreader` (literary body/serif) + `JetBrains Mono` (HUD/enamel telemetry)

## 1. Visual Diff Summary (`qa/baseline-m4/` -> `qa/r1/`)

| Screen | M4 Baseline (`qa/baseline-m4/`) | R1 Revision (`qa/r1/`, `VITE_REV=r1`) | Reason / Principle |
| :--- | :--- | :--- | :--- |
| `01-loader` | `SIGNAL EXPRESS`, `Train 00101 · Udaipur → Everywhere`, `#ffcf2e` band | `Neighbourhood Express`, `Train 00101 · Udaipur to Everywhere`, `Passenger: you`, `Class: window seat`, obsidian ambient `#07080b` radial scrim & gold band | Aligns voice & typography with `content/chrome.json` and R1 palette |
| `02-prologue-billboard` | Flat `#1b1714` brick wall, thick yellow border, giant white uppercase name across top, wall of text overlapping tiny right cutout + overlapping floating HUD box | Full obsidian night platform architecture SVG with overhead gooseneck lamp light falloff, asymmetric 2-column hoarding: large 2-sentence `Newsreader` lead + 4 interactive depth story beats (`01..04`) on left, large portrait cutout **in front of** behind-head `"Rakshit Trivedi"` on right | Eliminates wall-of-text & HUD overlap; delivers true 2.5D parallax hierarchy inspired by `eightythree-design.de` while retaining full bio text in DOM |
| `03-act1-dusk` & `04-act1-night` | 2D side-scrolling purple/orange bands & brown radial paint wash; stations named `Noise Junction`, `Signal Pass`, `Everywhere` | First-person 1-point railway perspective canvas (converging steel rails, OHE catenary gantries, sodium platform lamp halos, Indian railway horizon/viaduct arches, scroll velocity camera sway), coach window bezel reflections, left-aligned italic serif narration, station sequence `Udaipur Platform → Moonlit Viaduct → The Workshop → Control Cabin` | Shifts camera perspective inside the night train corridor and retires off-theme `signal/noise` wording |
| `05-act2-workshop` | Dark wireframe room outline, white pill plaques, dark bordered UI icon cards | Layered tungsten-pendant painted room backdrop, brushed enamel/brass shelf plaques with rivets, illustrated SVG workbench props (`NeuroSpeak`, `EEG-RL`, `Stock Predictor`, `LendIQ`, `UrbanIQ`, `Geo AI`) with ambient hover glow & hidden-until-focus desktop labels, plus subtle `"03 · THE TINGLE AT THE BACK OF THE NECK"` motif | Replaces wireframe placeholders with tactile room storytelling and preserves signal/noise strictly as one workshop motif |
| `06-act2-panel` | Centered modal panel with monospace HUD badge showing project name + `The Workshop` | Styled obsidian & gold panel paired with top telemetry pill (`NEUROSPEAK → THE WORKSHOP`), Escape close & camera pull-back preserved | Clean HUD continuity and legible panel typography |

## 2. Automated Verification & Lighthouse Comparison

- **Unit & Content Tests:** `npx vitest run` — `33` test files passed, `87` tests passed (`0` failures), including `tests/voice-guide.test.ts` scanning content & voice rules and `tests/revision.test.ts` guarding the `VITE_REV=r1` gate.
- **Static Checks:** `npm run lint`, `npm run format:check`, and `npm run type-check` exited `0`.
- **Console / Network / Overflow Checks (`qa/r1/metrics.json`):** Across `390x844`, `768x1024`, `1280x800`, and `1920x1080`: `consoleErrors: 0`, `pageErrors: 0`, `failedRequests: 0`, horizontal overflow `false`, `h1` count `1`, accessible button & image attributes verified, Escape closes panel.
- **Reduced Motion:** `prefers-reduced-motion: reduce` verified (`matchesReducedMotion: true`, `.workshop__narration` immediately visible at `opacity: 1`).
- **M4 Baseline Preservation (`VITE_REV` unset):** Verified headless preview renders `SIGNAL EXPRESS`, `Train 00101 · Udaipur → Everywhere`, `.signal-hud` (`NOW── NEXT── KM── KM/H── illustrative data`), `.billboard__wall-svg`, and zero `.r1-chrome`.
- **Lighthouse Mobile Audit (Chromium 13.7.0, headless preview):**
  - **M4 (`VITE_REV` unset):** Performance `100` | Accessibility `100` | Best Practices `100` | SEO `82` | LCP `1344 ms` | CLS `0.025`
  - **R1 (`VITE_REV=r1`):** Performance `99` | Accessibility `100` | Best Practices `100` | SEO `82` | LCP `1301 ms` | CLS `0`
