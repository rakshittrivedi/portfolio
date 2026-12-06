# R1 Visual Reference Study & Adaptation Map (`VISUAL-REVISION.md`)

**Reference Studied:** `https://www.eightythree-design.de/` (inspected live at `1280×800` desktop across the full ~`19,240px` scroll journey and `390×844` mobile; `/reference/eightythree/` directory was absent in workspace).
**Policy:** Principles only. Zero code, markup, assets, copy, or brand elements are copied from the reference.
**Scope Clarification (Owner Directive):** R1 is a **full visual theme AND full-bleed background/world overhaul** (not just a colour/font reskin). Both the flat M4 brick platform wall (`Prologue`) and sideways gradient silhouette backdrops (`Act I`) will be replaced behind `VITE_REV=r1` with deep obsidian atmospheric perspective scenes, illuminated architectural landmarks/lamps, and first-person depth visuals matching the atmospheric standard of `eightythree-design.de`.

---

## 1. Visual & Structural Principles Observed vs. R1 Mapping

### A. Palette & Atmospheric Contrast
- **Principle Observed:** Near-black obsidian void (`~#07080b`) dominates >80% of the canvas so translucent UI strips (`~80%` dark scrim + crisp hairline borders) and sparse luminous accents command focus without visual clutter. Rather than one static highlight colour across all scenes, **active station accents rotate subtly by stop** (warm amber gold at departure, rose/coral mid-route, cool cyan/blue at open corridor, soft emerald/mint before final approach) to tint horizon haze, active rail markers, and action borders.
- **Our Mapping:**
  - **Adopt:** True dark night void as default ground (`--color-ink-navy` deepened/calibrated for atmosphere), translucent top/bottom chrome with `1px` hairlines, and subtle station-keyed accent shifts across scenes.
  - **Adapt:** Ground accent progression in Indian railway palette (sodium-vapor amber & marigold `#ffcf2e` / `#ffaa00`, dusk terracotta `#c06c3a`, signal green `#2dc653`, warm cream `#f5f0e8`) instead of cold European tech neons.

### B. Typography (Roles, Weights, Scale, Tracking, Case)
- **Principle Observed:** Restraint to **two typography mechanisms**: an architectural thin/light humanist sans for oversized sentence-case display (`weight 200–300`, tight negative letter-spacing `-0.05em` to `-0.06em`, `line-height: 0.90`, zero all-caps!) + lightweight readable body (`300–400`, ~`16–18px`), paired with **small uppercase monospace** (`10–11px`, `weight 400`, wide tracking `+0.18em` to `+0.20em`) reserved strictly for metadata kickers (`01 · STOP · TOPIC`), telemetry counters, chip labels, and buttons.
- **Our Mapping:**
  - **Adopt:** Drop heavy condensed all-caps display (`Bebas Neue`) on the hero name & dialog titles; restrict uppercase strictly to small monospace metadata, HUD counters, chips, and station plates; keep major headings & hero statement in editorial sentence case with disciplined tight leading.
  - **Adapt (Step 3 Spec):** Test **Refined Sans (Display & UI) + Editorial Serif (Narration & Bio) + HUD Mono** across three pairings (`Bricolage Grotesque + Instrument Serif`, `Inter Tight + Fraunces`, `Barlow + Newsreader`) in `/dev/type` so storytelling feels warmer and literary while retaining architectural discipline.

### C. Layout & Whitespace
- **Principle Observed:** Pinned `100vw × 100vh` viewport organized into an **asymmetric split canvas**: editorial copy lives strictly in the left `42%–48%` column (`max-width ~46ch`) while the right `52%–58%` remains open negative space for sculptural visuals, lighting falloff, and vanishing-point depth. On desktop, no boxed card wraps headings; copy floats cleanly against dark ground with soft radial clearance.
- **Our Mapping:**
  - **Adopt:** Left-anchored prose / asymmetric visual breathing room in Prologue billboard and transit station moments, plus clean non-overlapping chrome edges.
  - **Skip / Fix:** The reference's mobile `390px` layout clips its top-right Skip button horizontally and collides departure column labels inside its narrow board; our `390px` and `768px` grids will explicitly stack cleanly with `min-width: 0` and generous top clearance.

### D. Scene Composition & Camera
- **Principle Observed:** Strong **first-person forward railway perspective** — tracks converging into a central or slightly offset horizon vanishing point, overhead catenary gantries rushing steadily past overhead, subtle camera lean/sway reacting to scroll velocity, and distinct spatial landmarks surfacing cleanly out of mist as each station nears.
- **Our Mapping:**
  - **Adopt / Adapt:** Evolve Act I beyond sideways parallax hills/fence layers alone into a **first-person window view looking obliquely forward along the corridor**: receding track/catenary posts in perspective, passing sodium platform lamps with volumetric halo cones, subtle window-glass interior reflections, and velocity-coupled camera acceleration/sway (keeping existing SVG/Canvas lightweight architecture first, with a dedicated `spike/transit-3d` comparison in Step 5d).
  - **Home Base Billboard:** Recompose from the cramped M4 stacked text + tiny corner cutout into a true 2.5D lit hoarding: large owner portrait layered **in front of** the name, first two bio sentences large as the lead beside it, and remaining bio split into depth-staggered captions revealed cleanly with parallax.

### E. Depth, Lighting & Atmosphere
- **Principle Observed:** Darkness is active, never flat `#000`: horizons carry low mist gradients, foreground objects cast subtle ground reflections, and localized point sources (suspended lamps, glowing windows, circular bokeh halos) illuminate nearby silhouettes cleanly while distant geometry dissolves into fog.
- **Our Mapping:**
  - **Adopt:** Warm downward lamp spill + falloff gradient on the Home Base brick wall, horizon mist + amber lamp bloom along Act I transit, and tungsten chiaroscuro pools lighting physical props in the Act II Workshop instead of flat floating dark cards.

### F. Motion Style & Pacing
- **Principle Observed:** Continuous scroll maps 1:1 to travel distance with intentional rhythm shifts between **Station Beats** (landscape eases in, left-column headline + concise prose + tags settle cleanly at crisp legibility, speed drops) and **Cruising Corridors** (prose exits completely so wide open rails, catenary poles, moon/lamps, and `KM` / `KM/H` velocity fill the screen without text competition).
- **Our Mapping:**
  - **Adopt:** Clear separation between calm **station stop beats** and uncluttered **night-run stretches** in Act I (retiring cramped mid-flight radar blackouts that obscure the passing view).
  - **Preserve:** Hard `prefers-reduced-motion: reduce` support stopping camera sway, parallax lerp, particle loops, and crossfading directly with no spatial shift.

### G. UI Furniture (Station Board, Counters, Progress Rail, Skip, Controls)
- **Principle Observed:**
  1. **Top Bar (Slim & Integrated):** Minimal logo top-left; compact pill bar top-right housing active route badge (`ROUTE · ORIGIN → DEST`), live decimal `KM`, `KM/H`, and audio toggle, sitting cleanly **above** a tight action row (`Nav`, `Skip`) — never covering content underneath.
  2. **Bottom Progress Rail:** Full-width slim bottom track showing every numbered station node (`01`..`N`), colour-coded circle indicators, animated glowing progress head, and tiny mono label beneath. (On narrow mobile `390px`, compact nodes collapse label spam to show the active stop cleanly.)
  3. **Departure Board:** Embedded inline inside the Hero departure section cleanly instead of competing over top UI chrome.
- **Our Mapping:**
  - **Adopt & Adapt:** Replace M4's chunky top-right floating HUD box + `"illustrative data"` label + `"── "` placeholder dashes + `"Everywhere"` stop with:
    - An **integrated slim top chrome bar** (train route `Neighbourhood Express`, real scroll-driven station `NOW` / `NEXT`, accurate `KM` & `KM/H`, Navigator button, and accessible `"Skip the journey"` button);
    - A **slim bottom station rail** tracking route milestones accurately across desktop and mobile without edge clipping.

### H. Loading & Transitions
- **Principle Observed:** Immediate, lightweight entry into Station 01 with crisp monospace timing micro-cues, audio disabled by default with explicit opt-in toggle, and smooth opacity/translate crossfades synced to scroll landmarks.
- **Our Mapping:**
  - **Preserve & Refine:** Keep our custom Boarding Pass **Loader + Seed `1` Autograph reveal**, updated exclusively through content files (`Neighbourhood Express`, `Passenger: you`, `Class: window seat`) with fast entrance into the recomposed Home Base Station Billboard.

---

## 2. Distinct Identity Guardrails (What Must Stay Unmistakably Ours)

1. **Indian Railway Grounding:** Warm ochre plaster platform walls, cautionary station-yellow hoarding trim (`#ffcf2e`), sodium-gold platform lamps, perforated IRCTC-inspired cream boarding ticket (`#f5f0e8`), broad-gauge catenary silhouettes, and mechanical brass signal-cabin levers (`Act III`).
2. **Rakshit Trivedi's Voice & Personal Story:** First-person narrative spanning builder, public speaker, researcher, kindness, mountains, philosophy, and Spider-Man motif — broadened beyond "signal/noise" (`"the tingle"` retained subtly once in the Workshop).
3. **Seed `1` Procedural Autograph:** Keeps the bespoke hand-drawn variable-width ribbon autograph reveal inside the boarding pass.
4. **Home Base Interactive Parallax Billboard:** Preserves our multi-plane brick platform wall, yellow hoarding frame, lens glint, and owner cutout layered in depth.
5. **Workshop Maker Room & Interactive `ArchDiagram`s (`Act II`):** Preserves our grained tungsten-lit maker workshop (reworked visually from UI boxes into illustrated bench/desk/map objects), `Mentaify` and `Prashikshan` brass/enamel shelf plates, camera push/pull modal panels, and honest synthetic/concept tags inside architecture demos.
