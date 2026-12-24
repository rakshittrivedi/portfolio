<div align="center">
  <img src=".github/assets/rakshit-sunglasses.png" alt="Rakshit Trivedi" width="230" />

  <h1>Neighbourhood Express — Rakshit Trivedi</h1>

  <p>
    <strong>A friendly neighbourhood builder.</strong><br />
    <em>Kind. Curious. Unhurried.</em>
  </p>

  <p>
    <a href="https://portfolio-taupe-rho-67.vercel.app"><strong>Live Draft Preview (Vercel)</strong></a>
    &nbsp;&middot;&nbsp;
    <a href="https://rakshittrivedi.cv">Target Domain (<code>rakshittrivedi.cv</code>)</a>
    &nbsp;&middot;&nbsp;
    <a href="mailto:rakshittrivedi106@gmail.com">Email</a>
    &nbsp;&middot;&nbsp;
    <a href="https://www.linkedin.com/in/rakshit-trivedi-794b9234b">LinkedIn</a>
  </p>
</div>

---

## Live Status

| Surface | Status | Endpoint |
| --- | --- | --- |
| **Frontend (Draft Live)** | Live on Vercel Edge (`bom1`, HSTS + CSP headers) | https://portfolio-taupe-rho-67.vercel.app |
| **Navigator & Mail API** | Live on Cloudflare Workers (`@cf/meta/llama-3.1-8b-instruct` + Workers KV + Resend) | https://signal-express-navigator.signal-express-navigator.workers.dev |
| **Canonical Domain** | Planned DNS cutover | https://rakshittrivedi.cv |

> **Draft Notice:** The production build is currently hosted at [`portfolio-taupe-rho-67.vercel.app`](https://portfolio-taupe-rho-67.vercel.app) ahead of pointing `rakshittrivedi.cv` DNS. Interactive project demos clearly mark exploratory models as **`concept` / `illustrative data`**.

---

## About Me & The Concept

I'm **Rakshit Trivedi** — a B.Tech Computer Science & Engineering (AI specialization) student entering my third year at **Geetanjali Institute of Technical Studies (GITS), Udaipur** (affiliated with RTU). Beyond building AI and embedded systems, I serve as **GDG AI/ML Lead** on campus, **Google Student Ambassador (Gemini Program 2026)**, completed an **ML internship at Infyntrek**, speak on technical stages, write research papers, and head to the mountains when the world gets loud.

Instead of a static grid of cards, this portfolio is built as an **overnight rail journey (`Train 00101 · Udaipur → Everywhere`)**:

- **Obsidian (`#07080b`) + Sodium Amber (`#f0c48a`) atmosphere** built in code with layered CSS depth cones, SVG architectural linework, and a procedural Three.js rail corridor alongside 2.5D parallax.
- **Zero-clutter navigation & accessibility:** Custom SVG stroke-drawn autograph boarding pass, scroll-driven bottom station rail, instant `"Reading view"` (`skip-journey` mode), `prefers-reduced-motion` support, and a full **AI Navigator** (`?`) backed by Workers AI with deterministic Tier-3 local FAQ retrieval fallback.

---

## Journey Architecture (5 Acts + Prologue & Epilogue)

```mermaid
flowchart LR
  L["00 · Boarding Pass<br/>Autograph SVG & Train 00101"] --> P["01 · Prologue<br/>Station Billboard & Bio"]
  P --> A1["02 · Act I — Night Ride<br/>Window Perspective & Three.js Corridor"]
  A1 --> A2["03 · Act II — The Workshop<br/>6 System Architecture Inspector Panels"]
  A2 --> A3["04 · Act III — Control Cabin<br/>10 Interlocked Skill Levers"]
  A3 --> A4["05 · Act IV — Concourse Hall<br/>Speaking, Research & Roles"]
  A4 --> A5["06 · Act V — Moments Gallery<br/>4 Event Galleries & Lightbox"]
  A5 --> E["07 · Epilogue — Dawn Platform<br/>Ethos & Direct Email Dispatch"]
```

---

## Technical System Architecture

```mermaid
flowchart TB
  subgraph Client["Browser Client · Vite + TypeScript + GSAP + Three.js"]
    UI["Scrollytelling Scenes & Interactive SVG Inspectors"]
    NAV["Navigator Drawer"]
    FORM["Epilogue Direct Dispatch Form"]
    KB_LOCAL["Deterministic Tier-3 Local KB Fallback"]
  end

  subgraph Edge["Vercel Edge Network"]
    STATIC["Prebuilt Static Bundle (WebP/AVIF, Self-Hosted WOFF2 Fonts)"]
    SEC["Security Headers (HSTS, CSP, X-Content-Type-Options, Referrer-Policy)"]
  end

  subgraph CF["Cloudflare Worker · signal-express-navigator"]
    CORS["CORS & Method Guard (rakshittrivedi.cv & *.vercel.app)"]
    RL["Workers KV Rate Limiter (20 req/min per IP)"]
    TURN["Optional Cloudflare Turnstile Verification"]
    AI["Tier 1: Cloudflare Workers AI (@cf/meta/llama-3.1-8b-instruct)"]
    KB_SRV["Tier 3: Server Deterministic KB Retrieval"]
    MAIL["Resend Email API"]
  end

  Edge --> Client
  NAV -->|"POST /chat (SSE)"| CORS
  FORM -->|"POST /contact"| CORS
  NAV -.->|"Offline / Quota Fallback"| KB_LOCAL
  CORS --> TURN --> RL
  RL --> AI
  AI -.->|"Quota 3036 / Error"| KB_SRV
  RL --> MAIL -->|"rakshittrivedi106@gmail.com"| INBOX["Owner Inbox"]
```

---

## Projects Inside the Workshop (`Act II`)

Every project card in the Workshop opens an interactive **System Architecture & Sandbox Inspector** built from `content/architectures/*.json`.

### 1. NeuroSpeak — Assistive EOG Blink Communication Device
> *"A blink is a very small sentence."*

| Aspect | Detail |
| --- | --- |
| **Goal** | Low-cost assistive speech & caregiver alert system for speech/motor-impaired users |
| **Pipeline** | `EOG Electrodes` → `Signal Conditioning` → `ESP32 (250 Hz ADC)` (+ `Touch Switch`) → `Voice Output` + `Caregiver Dashboard` |
| **Hardware & Stack** | EOG analog front-end, ESP32 microcontroller, React + Firebase real-time dashboard |
| **Milestones** | **Cost target < ₹5,500** (vs. ₹1 lakh+ commercial eye-trackers) · **2 working prototypes** · **3rd place hackathon** |

```mermaid
flowchart LR
  EOG["EOG Electrodes<br/>(µV Blink Signal)"] --> COND["Signal Conditioning"]
  COND -->|"ADC 250 Hz"| ESP["ESP32 Controller"]
  TOUCH["Touch Sensor<br/>(Alt Switch)"] --> ESP
  ESP -->|"Speak"| VOICE["Voice Alert Output"]
  ESP -->|"Event Log"| DASH["React + Firebase<br/>Caregiver Dashboard"]
```

---

### 2. EEG-RL — Multi-Paradigm Resting-State EEG & Explainable RL Pipeline
> *"A brain, listening to itself."*  
> Repository: [rakshittrivedi/eeg](https://github.com/rakshittrivedi/eeg)

| Aspect | Detail |
| --- | --- |
| **Scope** | Compares **Classical ML**, **Deep EEG Nets**, and **RL Agents (`DQN`, `PPO`, `A2C`, `A3C`)** under strict **subject-disjoint `GroupKFold`** splits |
| **Leakage Hygiene** | Bandpass filtering, notch suppression, and standardization fit strictly on training subjects before evaluation |
| **Explainability & QA** | **SHAP** attributions & saliency maps · **96 tests, 88% coverage** |
| **Disclosure** | *Benchmarked on synthetic data only — not clinically validated. Built for an undisclosed freelance client.* |

```mermaid
flowchart LR
  EEG["Resting EEG<br/>(Per Participant ID)"] --> PRE["Fold-Safe Preprocessing"]
  PRE --> SPEC["Welch PSD & Band Power<br/>(Delta / Theta / Alpha / Beta / Gamma)"]
  SPEC --> M1["Classical ML Baselines"]
  SPEC --> M2["Deep EEG Nets"]
  SPEC --> M3["RL Agents (DQN · PPO · A2C · A3C)<br/>+ Cost-Sensitive Reward"]
  M1 & M2 & M3 --> EXP["Calibrated Screening + SHAP / Saliency"]
```

---

### 3. Stock Return Predictor *(Concept)*
> *"A crowd with a pulse and no manners."*

- **Architecture:** `NSE Historical OHLCV` → `Corporate-Action & Split Cleaning` → `Lag / Volatility / Momentum Features` → **Core regression & ranking written from scratch in pure NumPy (zero `scikit-learn`)** → `Walk-Forward Backtesting Engine` (zero lookahead bias) + diagnostic plots.
- **Status:** Marked `concept` pending final model & feature confirmation.

---

### 4. LendIQ — Safe Pre-Application Loan Eligibility Simulator
> *"A refusal that never reaches your record. And the night the sky was falling, when we kept working anyway."*

- **Architecture:** `Free-Text Applicant Input` → `NLP Intake Extraction` → `Structured Income / Debt / Credit Fields` → `Deterministic Rule Engine` → `Transparent PASS / FAIL Result` **without running a hard credit inquiry or touching CIBIL**.
- **Recognition:** Finished in the **Global Top 25 at MUJ HackX 3.0**.

---

### 5. UrbanIQ — Geospatial Hospital Site Recommender *(Concept)*
> *"A city decides where to build its mercy."*

- **Architecture:** `Spatial Hex Grid` → **`3 km` Existing Hospital Coverage Exclusion Filter** → `Weighted Multi-Factor Accessibility & Demand Scorer` → `Ranked Underserved Urban Site Recommendations`.
- **Status:** Marked `concept` while final scoring weights are under review.

---

### 6. Geo AI — Aerial & Cadastral Land Parcel Anomaly Detector *(Concept)*
> *"The land remembers what the paperwork forgot."*

- **Architecture:** `Orthophoto Imagery & Cadastral Records` → `AI Edge / Boundary Segmentation` → `Structured Parcel Polygons` → `Topological Anomaly Detector` flagging:
  1. **Boundary Mismatch** (overlapping or missing borders)
  2. **Size / Shape Mismatch** against official records
  3. **New Construction / Land-Use Change**

---

### Workshop Shelf Plaques & Concourse Leadership
- **Mentaify** — AI-powered student wellness app (Smart India Hackathon 2025)
- **Prashikshan** — Smart India Hackathon platform serving **~1,000 active users**
- **Concourse (`Act IV`)** — **Public Speaking** (Startup Talks, campus stages, GDG workshops), **Research Writing**, **GDG AI/ML Lead**, **Google Student Ambassador (Gemini Program 2026)**, **ML Intern at Infyntrek**
- **Moments (`Act V`)** — EXIF/GPS-stripped WebP/AVIF photography galleries from **HackX 4.0 (2026)**, **Techmanthan (2026)**, **MUJ HackX 3.0 (2025)**, and **Startup Talks (2025)**

---

## Tech Stack & Quality Gates

| Layer | Technology |
| --- | --- |
| **Frontend** | TypeScript, Vite 8, GSAP + ScrollTrigger, Three.js, CSS Design Tokens (`@fontsource-variable/*`) |
| **Backend / AI** | Cloudflare Workers, Workers AI (`@cf/meta/llama-3.1-8b-instruct`), Workers KV, Resend REST API, Turnstile |
| **Media Pipeline** | `sharp` build pipeline (`scripts/build-photos.mjs`) generating stripped WebP + AVIF event galleries |
| **Verification** | ESLint, Prettier, TypeScript (`root` + `worker`), **37 Vitest suites (104 tests)**, CSP/security header checks, GitHub Actions CI |

---

## Local Development

```bash
# Install dependencies
npm install
npm --prefix worker install

# Run development server (defaults to R1; pass VITE_REV=m4 for archived M4 baseline)
npm run dev

# Inspect typography specimens route
# Open http://localhost:5173/dev/type

# Run full quality suite (lint, format, type-check, tests, photo build, Vite bundle)
npm run lint && npm run format:check && npm run type-check && npm --prefix worker run type-check && npm test && npm run build
```

---

## Privacy & License Note

- Raw portrait sources (`assets/portfolio item/`), source cutouts (`assets/source/`), and generated portrait variants (`assets/generated/`) are excluded from Git history via [`.gitignore`](.gitignore). Production deployments ship prebuilt static bundles via Vercel CLI so generated portraits render live without committing private imagery to public Git history.
- Event gallery photography in `public/events/` has all EXIF/GPS metadata stripped at build time by [`scripts/build-photos.mjs`](scripts/build-photos.mjs).
- Spider-Man is mentioned in narrative copy strictly as a personal motif with no affiliation or endorsement implied.
