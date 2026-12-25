# UI/UX Polish Audit — R2 (`ui/r2-polish`)

- **Baseline Tag:** `pre-ui-r2` (`76cec61`)
- **Working Branch:** `ui/r2-polish`
- **Baseline Screenshots:** [`qa/baseline-ui-r2/`](qa/baseline-ui-r2/) (45 PNGs covering `01-loader` through `09-departure` across `390`, `768`, `1280`, `1440`, and `1920` px)
- **Automated Metrics:** [`qa/baseline-ui-r2/audit-metrics.json`](qa/baseline-ui-r2/audit-metrics.json)
- **Runner Note:** `playwright` is not installed in `package.json`; baseline screenshots and automated DOM/contrast/overlap measurements were executed against local headless Google Chrome via built-in Node WebSocket CDP (`audit-ui-r2.mjs`). Before implementing the automated CI/regression overlap check, confirm whether you want **`@playwright/test`** added to `devDependencies` (sole new dependency) or a zero-dependency Node CDP script (`scripts/verify-ui-overlap.mjs`).

---

## 1. Automated Baseline Summary

| Viewport | Horizontal Overflow | `scrollHeight` | Text Nodes `< 12px` | Contrast `< 4.5:1` (or `< 3:1` large) | Scroll Positions w/ Fixed Overlap |
| --- | :---: | :---: | :---: | :---: | :---: |
| `390×844` | `false` | `12891 px` | **60** | **3** *(+3 placeholders)* | **16 / 35** *(50 content overlaps)* |
| `768×1024` | `false` | `14217 px` | — | — | — |
| `1280×720` | `false` | `9724 px` | **61** | **5** *(+3 placeholders)* | **33 / 33** *(99 rail collisions, 55 content overlaps)* |
| `1440×900` | `false` | `11840 px` | — | — | — |
| `1920×1080` | `false` | `14180 px` | — | — | — |

---

## 2. Automated Contrast Failures

| Section | Selector | Text / Sample | Computed `fg` on `bg` | Ratio | Min | Notes |
| --- | --- | --- | --- | :---: | :---: | --- |
| Prologue | `h1#billboard-owner-name.billboard__name` | `"Rakshit Trivedi"` (`97.3px`) | `rgb(64,63,64)` on `rgb(7,8,11)` | **1.92** | `3.0` | Real failure — too dim and hidden behind portrait |
| Workshop | `p.workshop__motif` | `"03 · THE TINGLE AT THE BACK OF THE NECK"` (`10.4px`) | `rgb(112,93,68)` on `rgb(7,8,11)` | **3.17** | `4.5` | Real failure — below `4.5:1` and below `12px` |
| HUD | `span.r1-chrome__sep--next` | `"→"` (`11px`) | `rgb(72,74,76)` on `rgb(7,8,11)` | **2.24** | `4.5` | Low-contrast arrow separator (raise or mark `aria-hidden`) |
| Epilogue | `input#epilogue-name` placeholder | `"Your name"` (`15px`) | `rgb(117,117,117)` on `rgb(7,8,11)` | **4.35** | `4.5` | Real failure — browser default `#757575` placeholder |
| Epilogue | `input#epilogue-email` placeholder | `"you@domain.com"` (`15px`) | `rgb(117,117,117)` on `rgb(7,8,11)` | **4.35** | `4.5` | Real failure |
| Epilogue | `textarea#epilogue-message` placeholder | `"Project idea, hackathon..."` (`15px`) | `rgb(117,117,117)` on `rgb(7,8,11)` | **4.35** | `4.5` | Real failure |
| Workshop | `div.workshop-plaque` *(false-positive note)* | Mentaify / Prashikshan (`11px`) | `rgb(24,20,16)` on gradient `#f3dfc1` | *1.09 reported* | `4.5` | Automated walk only read solid `background-color`, not `linear-gradient(...)` brass fill — visually high contrast, but still fails `12px` type floor (`11px`) |

*Visual-only contrast catch:* On `09-departure-1280.png` and `09-departure-1920.png`, the translucent bottom progress rail sits directly over the `#f5f0e8` cream footer band, rendering light rail labels (`01 Udaipur Platform`, `02 Moonlit Viaduct`, etc.) washed out / nearly invisible.

---

## 3. Automated Text Nodes Under `12px` (`1280×720`, 61 nodes total)

Grouped by component (all confirmed at `1280×720`; `390×844` mirrored 60 nodes):

- **Prologue:** `button.billboard__caption-tab` (`01`, `02`, `03`, `04`) — `10.4px`
- **Workshop:** `.workshop-plaque` (×2) — `11px`; `p.workshop__motif` — `10.4px`
- **Workshop Modal SVG (`modalCheck`):** edge labels (`µV EOG`, `ADC 250 Hz`, `alt switch`, `speak`, `event log`) — `10px`; node labels (`EOG Electrodes`, `Signal Conditioning`, etc.) — `11.5px`
- **Control Cabin:** `span.lever-unit__label` (×10 levers) — `10.88px`
- **Concourse:** `span.concourse-stall__kicker` (×4) — `10.4px`
- **Gallery (Moments):** `span.hoarding__count` (`4/5/6 photos`) — `10.56px`
- **Epilogue:** `.epilogue__link` / `.epilogue__link--copy` (×3) — `10.88px`; `.epilogue__contact-kicker` — `10.4px`; `label` (Name, Email, Message) — `10.56px`; `.epilogue__counter` (`0 / 1200`) — `9.92px`; `.epilogue__submit` — `11.52px`
- **Footer:** `.site-footer__link` (×3) — `11.84px`
- **Top HUD (`.r1-chrome`):** mark, brand label, station, next, arrow, km, km/h (all scroll snapshots) — `11px` (`10px` on `390`); `.r1-chrome__btn` (`Workshop ↓`) — `10.4px`
- **Bottom Rail (`.r1-rail`):** `.r1-rail__label` (×5 stops) — `10px`
- **Skip Journey pill:** `button.skip-journey-btn` — `9.28px`

---

## 4. Automated Fixed-Element Overlaps

- **`1280×720` (`33 / 33` scroll positions affected):**
  - `button.skip-journey-btn` overlaps `.r1-rail` label **`05 Dawn Platform`** at every single scroll stop (**99** element collisions).
  - Top HUD (`.r1-chrome`) overlaps Epilogue contact card header (`DIRECT DISPATCH · END OF THE LINE` clipped on `09-departure-1280.png`).
  - Bottom rail (`.r1-rail`) overlaps:
    - Concourse lower stalls (`Community & Roles` and `And a good deal more` cut directly under rail in `07-concourse-1280.png`).
    - Gallery lower captions (`MUJ HackX 3.0, 2025`, `Startup Talks, 2025` sitting right on the rail line in `08-gallery-1280.png`).
    - Footer cream band (`09-departure-1280.png`, `09-departure-1920.png`).
- **`390×844` (`16 / 35` scroll positions affected):**
  - `header.r1-chrome` overlaps Prologue headline/caption/tagline, Ride narration lines, Workshop `Mentaify` plaque, and Gallery `Startup Talks` card (`09-departure-390.png`).
  - `button.skip-journey-btn` overlaps `"UNHURRIED."` (`02-home-base-390.png`), `Geo AI` (`04-workshop-390.png`), `HackX 4.0` corner (`08-gallery-390.png`), and `GITHUB` (`09-departure-390.png`).
  - `nav.r1-rail` cuts across Concourse `Public Speaking` card (`07-concourse-390.png`), `HackX 4.0` team faces (`08-gallery-390.png`), and Epilogue `rakshittrivedi106@gmail.com` button (`09-departure-390.png`).

---

## 5. Finding-by-Finding Verification

### P0 — Critical Functional & Visibility Defects

1. **Home Base (`02-home-base-1280.png`, `02-home-base-390.png`) — CONFIRMED**
   - `h1#billboard-owner-name` (`"Rakshit Trivedi"`) has contrast `1.92:1` (`rgb(64,63,64)`) and is obscured behind the sunglasses portrait (`Ra  it / Tr  di`).
   - Tiny `01`–`04` bio pager tabs are `10.4px` low-prominence pills. Replace with clearly visible labeled controls or progressive scroll reveal keeping full bio in DOM.
2. **Ride (`03-ride-1280.png`) — CONFIRMED**
   - Both `.transit-narration__line` elements sit inside the same overlapping region (`t=228..377` & `t=253..352`) and both read `opacity: 0` at mid-scroll (`03-ride-1280.png`).
   - Rail corridor SVG/canvas linework and lamp glow are far too faint — reads nearly empty obsidian.
   - Move to one active narration line at a time in a fixed safe area (`22–34px` fluid, high contrast), raise corridor line/glow visibility, and ensure zero duplicate floating station chips.
3. **Progress Rail — CONFIRMED**
   - No `--rail-h` space is reserved; content renders straight behind the bottom rail on Concourse, Gallery, and Footer.
   - `chromeJson.stations` defines only **5** scroll-progress stops (`01 Udaipur Platform`, `02 Moonlit Viaduct`, `03 The Workshop`, `04 Control Cabin`, `05 Dawn Platform`), missing **Concourse** and **Gallery** — should represent all **7** real sections (`Home Base`, `Ride`, `Workshop`, `Control Cabin`, `Concourse`, `Gallery`, `Departure`) synced to real scroll positions (in `07-concourse-390.png` and `08-gallery-390.png`, `04 Control Cabin` remained active).
   - `SKIP THE JOURNEY` directly covers `05 Dawn Platform` at `1280px` and collides with content across `390px`.
4. **HUD (`src/components/HUD/HUD.ts`) — CONFIRMED**
   - No `--hud-h` / `scroll-padding-top` reservation; jumping/scrolling lands headings and the Epilogue contact card header (`09-departure-1280.png`) underneath the fixed header.
   - Jump button text is hardcoded to `'Workshop ↓'` (`HUD.ts:200`) and always targets `#act-2` (`HUD.ts:309`) regardless of current section.
5. **Workshop Hotspots (`04-workshop-1280.png`, `04-workshop-390.png`) — CONFIRMED**
   - All 6 hotspots show `labelOpacity: "0"` at rest on desktop (no visible labels).
   - `makerRect` (`l=23..260, t=333..682`) collides with `LendIQ` (`l=218..339`) and `NeuroSpeak` (`l=180..301`).
   - On `390×844`, the folding-chair portrait head is sliced behind the workbench ledge under `UrbanIQ`.
   - Keep all 6 hotspots `>= 44px`, visibly labeled, glowing on hover/focus, with a one-time pulse hint on first view, all cleanly inside one `1280×720` viewport with zero portrait/plaque overlap.

### P1 — Hierarchy, Tokens, Modals & Section Separation

6. **Type Floor — CONFIRMED:** 61 nodes under `12px` at `1280×720` (60 at `390×844`), including modal diagram text (`10px`/`11.5px`). Enforce: body `>= 16px`, UI/diagram labels `>= 12px`, measure `60–70ch`.
7. **Colour Roles & Act Temperatures — CONFIRMED:** `src/styles/tokens.css` lacks semantic surface/text-level tokens and per-act lighting temperature tokens (platform warm lamp, ride cool, workshop tungsten, cabin amber/green, concourse neutral warm, dawn soft).
8. **Card & Border Consolidation — CONFIRMED:** Cards currently mix ad-hoc rgba alpha borders, solid yellows, dashed outlines, and varying radii (`0.45rem`, `0.55rem`, `0.75rem`, `8px`, `999px`) across billboard, lever, stall, hoarding, epilogue contact, and modal panels. Consolidate to **two** consistent variants.
9. **Architecture Modal (`05-workshop-modal-1280.png`) — CONFIRMED:**
   - `svgRect` is only `604×220` inside a `960×488` dialog (`viewBox="0 0 960 340"` doesn't scale to fill).
   - Edge labels (`10px`) collide with yellow curved paths; `"Signal Conditioning"` has an amber waveform drawn directly across the text `"Conditioning"`.
   - `backdropFilter: "none"` (no dim+blur), `bodyOverflow: "visible"` (no scroll lock), brass plaques remain brightly visible behind/adjacent to the modal.
   - Verify Escape close, focus trap, strict z-index scale, and stacked mobile layout.
10. **Concourse (`07-concourse-1280.png`, `07-concourse-390.png`) — CONFIRMED:** All 4 stalls default open with heavy pin rows, pushing bottom cards straight under the bottom rail. Add clear lead + collapsed summary cards with visible expand controls (zero copy removed) and comfortable spacing.
11. **Workshop ↔ Control Cabin Separation — CONFIRMED:** Needs generous vertical separation and clean transition boundary (`controlHeaderTop: 786` while `vh=720` leaves minimal buffer and visible seam on scroll).

### P2 — Portraits, Gallery & Footer

12. **Portraits — CONFIRMED:** Define explicit portrait slot CSS tokens per section (`size`, `anchor`, `safe margin`) so no cutout clips behind desks/ledges or overlaps interactive controls.
13. **Gallery (`08-gallery-1280.png`) — CONFIRMED:** Constrained width inside a fixed 2×2 box pushes lower captions under the bottom rail. Expand to full-width responsive grid preserving the existing lightbox.
14. **Footer & Contact Form (`09-departure-1280.png`, `09-departure-1920.png`) — CONFIRMED:** Cream `#f5f0e8` footer creates an abrupt band behind the dark rail, contact card kicker clips under the top HUD at `1280×720`, and all 3 placeholders fail contrast (`4.35:1`).

---

## 6. Additional Findings Discovered During Audit

1. **Billboard Center Seam (`02-home-base-1280.png`, `02-home-base-390.png`):** A visible vertical lighting/gradient split runs straight down the horizontal center of the Home Base billboard frame.
2. **Modal Waveform / Label Collision (`05-workshop-modal-1280.png`):** Inside `NeuroSpeak`, the amber waveform SVG path draws directly through `"Conditioning"`, and edge text labels touch connector strokes.
3. **Skip Link Hitbox (`audit-metrics.json`):** `a.skip-link` appeared inside the `390` overlap scan (meaning its unfocused geometry stays inside the viewport rather than clipped off-screen until `:focus`).
4. **Mobile `390×844` Scroll Collision on Hero & Gallery:** `SKIP THE JOURNEY` covers `"UNHURRIED."` on Home Base and the top-right corner of the `HackX 4.0` photo; bottom rail slices across team faces in `HackX 4.0` and overlaps `rakshittrivedi106@gmail.com` in Epilogue.
5. **Workshop Portrait vs Workbench Cut on `390×844`:** The folding-chair cutout is positioned behind the shelf/desk line on mobile, clipping the head above the shoulders.

---

## 7. Proposed Implementation Sequence (After Approval)

1. **Phase 1 — Foundation & Global Tokens:** Global z-index scale (`--z-scene` → `--z-hud` → `--z-rail` → `--z-modal-backdrop` → `--z-modal` → `--z-skip-link`), layout reservation vars (`--hud-h`, `--rail-h`, `scroll-padding-top`), colour roles + per-act temperature tokens, 2 card variants, `>= 12px` type floor tokens.
2. **Phase 2 — Furniture:** Top HUD dynamic next-section button (`Workshop ↓` → real next section from DOM/data), 7-stop bottom progress rail synced to real active section (opaque/frosted backing so it never washes out over cream footer), relocate `Skip the journey` cleanly out of rail & content collision zones.
3. **Phase 3 — P0 Fixes *(STOP checkpoint for owner review)*:** Home Base billboard (legible `"Rakshit Trivedi"`, center seam fix, enlarged uncropped portrait, clear bio control/progressive reveal), Ride (single safe-area `22–34px` narration line, lifted corridor visibility), Workshop (6 visible-labeled `>= 44px` hotspots with pulse hint, zero maker/plaque overlap, single `1280×720` frame).
4. **Phase 4 — P1 & P2 Polish:** Architecture modal (scaled SVG `viewBox`, `>= 12px` text, waveform clearance, dim+blur, scroll lock, focus trap, stacking), Concourse expandable summary cards, Workshop↔Control Cabin separation, Portrait slots, full-width responsive Gallery, Footer & Contact Form polish.
5. **Phase 5 — Automated Verification & Report:** Scroll-position overlap test at `1280×720` & `390×844`, reduced-motion, keyboard/focus audit, Lighthouse check, before/after screenshots per section + deferred list.
