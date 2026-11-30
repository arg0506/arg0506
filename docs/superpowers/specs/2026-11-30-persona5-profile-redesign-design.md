# Persona 5 GitHub Profile Redesign — Design Specification

**Repository:** `arg0506/arg0506`  
**Theme:** Vol. 03 — *"Phantom Builder"* (Persona 5 / Phantom Thieves aesthetic)  
**Target Workspace:** `/home/Argha/Projects/arg0506`

---

## 1. Intent & Why

The existing Vol. 02 ("Kolkata night") profile README stacks 21 static SVGs that reuse the same dark-indigo rounded-rectangle card + twinkling stars + Georgia serif template across 7 long sections. The user found it boring and lacking creativity, and selected a **Persona 5 / Phantom Thieves** visual reference (`/home/Argha/Downloads/You'll never see it comiiiing for you.jpeg`) as the exact design direction to build from scratch.

This redesign replaces the entire Vol. 02 layout, assets, and stats pipeline with a tight, high-contrast, punchy **crimson-black-white** Phantom Thieves profile built around **Approach A (Faithful 1:1 Reference Layout)**.

---

## 2. Goals, Non-Goals & Anti-Goals

### Goals
- **Visual identity:** Recreate the energy, silhouette, color contrast, and asymmetric composition of the Persona 5 reference screenshot, tailored 100% to Arpan Roy (`@arg0506`).
- **Reliable live metrics:** Self-generate all live GitHub metric graphics (`stat-bar.svg`, `contributions.svg`, `streak.svg`) via GitHub Actions and Node.js (`.github/scripts/stats-card.mjs`) using the built-in `GITHUB_TOKEN`, eliminating third-party service outages/rate limits (`streak-stats.demolab.com`, `github-readme-activity-graph`).
- **Maintainable hybrid architecture:** Keep bio copy, social links, `[!CAUTION]` callout, tech stack icons, and project archive in native GitHub Markdown (`README.md`) while keeping bespoke visual artwork in clean, well-organized SVGs under `assets/`.
- **Clean slate:** Remove all legacy Vol. 02 SVG assets and the old contribution snake workflow step so the repository has zero dead art or mixed themes.

### Non-Goals
- Rebuilding all 17 projects as individual custom illustrated SVG cards (Vol. 02's approach).
- Adding a light-mode alternate asset set (the P5 crimson/black/white cards carry their own explicit `#0D1117`/`#0A0A0D`/`#E60012` surfaces so they read crisply regardless of viewer theme).
- Deploying an external web service or backend beyond GitHub Actions publishing to the `output` branch.

### Anti-Goals
- **Uniform card-in-a-box repetition:** Never wrap every section in identical rounded-rectangle SVG frames. Let native Markdown breathe alongside sharp, asymmetric P5 vector elements.
- **Third-party broken/rate-limited stat embeds:** Do not rely on `streak-stats.demolab.com` or `github-readme-activity-graph` for live cards.
- **External copyrighted raster hotlinks:** Do not hotlink external PNG/JPG character renders in `assets/hero.svg`; draw original high-contrast monochrome/crimson vector artwork directly in SVG.

---

## 3. Constraints

- **GitHub README rendering rules:**
  - GitHub strips `<script>`, `<style>`-external fonts, and interactive JS from SVGs loaded via `<img>`. All SVGs must use system-safe font stacks (`Impact`, `'Arial Black'`, `-apple-system`, `BlinkMacSystemFont`, `'Segoe UI'`, `monospace`) or vector path lettering for ransom-note display headlines so letter styling never breaks across OSes.
  - GitHub Markdown supports `<img align="left">`, `<img align="right">`, `<br clear="both"/>`, `<table width="100%">` with `valign="top"`, `<details>`, and `> [!CAUTION]` alerts.
  - Animations inside SVGs must use CSS `@keyframes` (pure CSS, no JS) and respect `@media (prefers-reduced-motion: reduce)`.
- **Live data scope:** `.github/workflows/profile.yml` runs on a 12h cron (`0 */12 * * *`), `workflow_dispatch`, and pushes to `.github/**`, publishing to the `output` branch via `crazy-max/ghaction-github-pages@v4`.
- **Verified personal data only:** All bio facts, roles, links, and project entries must come strictly from the existing `README.md` in `arg0506/arg0506` (no invented roles, metrics, or URLs).

---

## 4. Approaches Considered & Decision

- **Approach A — Faithful 1:1 Reference Layout *(Selected by user)*:** Recreates the exact layout, section order, and single-scroll visual balance of the reference screenshot: Hero banner -> Stat bar -> Asymmetric "Who Am I?" + Phantom Thief emblem -> Crimson action badges -> `[!CAUTION]` + Dagger -> "My Contributions" ribbon + Crimson spline chart -> 2-column grid (Tech Stack left; Crimson Featured Card + 3-col Streak card right), plus a compact collapsed `<details>` archive for the remaining projects.
- **Approach B — Reference Layout + "Calling Card" Featured Projects Row:** Inserts a 3-card crimson/black project row above the bottom grid. Not chosen because it stretches vertical height and dilutes the tight composition of the reference.
- **Approach C — Full-SVG Comic Strip:** Dropped because encoding all text inside SVGs recreates Vol. 02's maintainability and mobile-wrapping issues.

---

## 5. Detailed Design (What Was Decided & Explicit Design Calls)

### 5.1 Color & Typography System *(Design Call)*
- **Palette:**
  - Crimson Red: `#E60012` (primary panels, highlights, chart stroke, streak ring) and `#FF1A2B` (bright accents)
  - Pitch Black: `#050507` / `#0A0A0D` (card fills, ransom-note tiles)
  - GitHub Dark Surface: `#0D1117` (seamless outer edges for transparent/borderless integration)
  - Stark White: `#FFFFFF` (primary text, ransom-note contrast tiles, monochrome character highlights)
  - Muted Slate: `#9EA7B3` (secondary captions, date labels)
- **Ransom-note P5 Typography *(Design Call)*:** Render headline words (`ARPAN`, `MY CONTRIBUTIONS`, `MY TECH STACK`) using bespoke SVG tile groups (alternating black-on-white and white-on-black rotated rectangles/polygons with crisp vector/bold sans glyphs) rather than relying on an external font file that GitHub's SVG image proxy won't load.

### 5.2 Section-by-Section Layout (`README.md`)

1. **Hero Banner (`./assets/hero.svg`, `width="100%"`, `1200×300`)**
   - Full-bleed crimson (`#E60012`) banner with sharp angular black speed-stripes / subtle halftone dots and a crisp white/black border accent.
   - Left/Center: P5 ransom-note cutout letters spelling **`ARPAN`** above a skewed black-and-white subtitle strip **`AI ENGINEER · WEB3 · FULL-STACK`**, plus a small tilted **`@ARG0506`** tag.
   - Right *(Design Call — no personal photo supplied)*: Original high-contrast monochrome manga-inspired **Phantom Thief character silhouette** (masked blazer/collar silhouette, sharp cel-shaded highlights in pure white & black, dynamic halftone backdrop) paired with a bold white-and-black **`P5`-style monogram emblem (`A5` / `ARG0506`)**.
   - Clickable link wrapping the hero pointing to `https://arpanroy05.vercel.app/`.

2. **Live Stat Strip (`https://raw.githubusercontent.com/arg0506/arg0506/output/stat-bar.svg`, centered)**
   - Generated by `.github/scripts/stats-card.mjs` (`width="760"`, `height="54"`).
   - Displays 3 sharp angular P5 stat pills side-by-side:
     - `★ STARS` + count
     - `⑂ PUBLIC REPOS` + count (computed from GraphQL `repositories.totalCount`; or `FORKS` summed across owned repos if we fetch `forkCount` too — **Design Call:** use `STARS`, `FORKS`, and `FOLLOWERS` to match the reference screenshot's exact 3 metrics `STARS | FORKS | FOLLOWERS`, adding `forkCount` to the GraphQL query in `stats-card.mjs`!).
   - Style: Crimson red label block (`#E60012`) with white uppercase text paired with a pitch-black value block (`#0A0A0D`) with crisp white numbers and subtle red/white borders.

3. **"Who Am I?" Asymmetric Split Bio**
   - Left-floated custom SVG (`./assets/emblem.svg`, `align="left"`, `width="290"`, `viewBox="0 0 320 340"`):
     - Stylized Persona 5 Phantom Thieves-inspired **top hat & flame/circuit mask crest** in crimson red, pitch black, and stark white (subtle CSS floating bob + flame shimmer, respecting `prefers-reduced-motion`).
   - Right-side / wrapping native Markdown:
     - Heading: `<h3 align="right">Who Am I?</h3>` (matching the screenshot's right-aligned header above the bio).
     - Tight, high-impact 3-paragraph bio using inline code highlights (`` `...` ``) just like the reference image:
       - Paragraph 1: B.Tech student at `GCELT, Kolkata` (2025–2029) building where `AI agents`, `Web3`, and `community` meet — taking ideas from zero to shipped products on the road to `AI engineering`.
       - Paragraph 2: Founder & Founding Engineer at `Automa` (programmable money & policy wallets for autonomous AI agents) and Growth at `Nundina Finance`, alongside ecosystem & campus leadership as a `Stellar` & `Midnight` Ambassador, `AWS SBG` Lead, and founder of `Nakshatra Coding Club`.
       - Paragraph 3: Builds across `Next.js`, `TypeScript`, `Rust`/`Soroban`, `Solidity`, and `Python`; off the clock, co-founder of indie-pop band `The Midnight Echoes` (Bengali folk meets modern youth culture), into space, math, and Bengali heritage art.
   - `<br clear="both"/>` to end the float cleanly.

4. **"You can Click here" Action Bar**
   - Centered caption: `You can Click here`
   - Row of flat `for-the-badge` crimson shields (`#E60012` label/background with `#0A0A0D` / `#FFFFFF` high-contrast styling):
     - **Portfolio** (`https://arpanroy05.vercel.app/`)
     - **Resume** (`https://arpanroy05.vercel.app/Arpanroy_resumeup.pdf`)
     - **LinkedIn** (`https://www.linkedin.com/in/arpan-roy-75955031a`)
     - **X** (`https://x.com/arg05_06`)
     - **Gmail** (`mailto:arpanroy0506@gmail.com`)

5. **`[!CAUTION]` Calling Card + P5 Dagger**
   - Right-floated monochrome P5 dagger vector (`./assets/dagger.svg`, `align="right"`, `width="140"`): tilted crisp black-and-white inked dagger with subtle gleam animation.
   - Native GitHub alert block:
     ```markdown
     > [!CAUTION]
     > Code is never finished — every commit sharpens the edge.
     >
     > Built from curiosity, late nights in Kolkata, and shipping things that move real value.
     ```
   - `<br clear="both"/>`

6. **"My Contributions" Jagged Ribbon + Live Activity Graph**
   - Centered P5 jagged comic ribbon (`./assets/ribbons/contributions.svg`, `width="460"`): black jagged speech/cutout strip with crimson slash and tilted ransom-note letters spelling **`MY CONTRIBUTIONS`**.
   - Full-width live chart (`https://raw.githubusercontent.com/arg0506/arg0506/output/contributions.svg`, `width="100%"`, `1200×340`):
     - Dark `#0A0A0D` card with crisp `#2B2F3A` / `#E60012` border and dashed gridlines.
     - Plots the last 52 weeks (or 30 days / weekly aggregates — **Design Call:** plot weekly contribution totals across 52 weeks, or last 26 weeks for cleaner node spacing like the screenshot's ~15–20 visible dots, with glowing white-cored crimson dots, smooth cubic Bezier curve in `#E60012`, translucent crimson gradient fill beneath, and a `PEAK · N` marker). Let's plot the **last 20 weeks** (or 16–20 points) so each dot sits cleanly on the spline with visible spacing just like the reference screenshot!

7. **2-Column Bottom Grid (`<table>` with 50/50 split, `valign="top"`)**
   - **Left Cell:**
     - Centered jagged P5 ribbon (`./assets/ribbons/tech-stack.svg`, `width="340"`): **`MY TECH STACK`**.
     - Centered `skillicons.dev` icon grid (`https://skillicons.dev/icons?i=solidity,rust,ts,js,react,nextjs,tailwind,vite,flutter,nodejs,express,nestjs,supabase,postgres,firebase,python,aws,git&theme=dark&perline=6`) — 18 verified skills arranged in a clean 6×3 block matching the screenshot's grid density.
   - **Right Cell:**
     - **Top — Featured Project Calling Card (`./assets/featured-automa.svg`, linked to `https://arpanroy05.vercel.app/`):**
       - Bright crimson-red (`#E60012`) solid card (`560×175`) styled like the screenshot's red featured repo card (`Lembra-Plus-note-app`), featuring a crisp repo/calling-card icon, **`Automa`** title in stark black/white, concise 2-line description (*"Programmable money for autonomous AI agents — wallets, spend policies & human-set controls in one layer."*), and bottom tags (`AI AGENTS · WEB3 · FOUNDER`) + `↗` arrow.
     - **Bottom — Live 3-Column Streak Card (`https://raw.githubusercontent.com/arg0506/arg0506/output/streak.svg`, `560×185`):**
       - Dark `#0A0A0D` card with subtle border and 3 vertical columns separated by thin dark dividers, matching the reference screenshot:
         1. **Total Contributions (12 Mo):** big white bold number + `Last 365 days` date span.
         2. **Current Streak (Center):** iconic **crimson red circular ring** (`#E60012` stroke with small P5 flame accent at the top) framing the big white streak number + `Current Streak` label + date span.
         3. **Longest Streak:** big white bold number + `Longest Streak` label + date span.

8. **Collapsed Project Archive (`<details>`) + Minimal Sign-Off *(Design Call)***
   - Below the 2-column grid, a clean collapsed `<details><summary><b>🎭 Calling Cards — More Projects & Archive (16)</b></summary>` containing a crisp Markdown table of the remaining flagship & archive projects from the original README (Nundina Finance, Voxis, DevPulse, Vertex, Monad Arena, BidForge, Orion, Flowpilot, Qilo, Nutri-Mind, Kairo, Nundina Express, KrishiMitra, SurChain, CarbonLens AI, Portfolio v1) with their exact existing links and tags.
   - Minimal 1-line centered footer caption: `Less noise. More impact. · Kolkata (GMT+5:30) · আবার দেখা হবে` (or clean P5 calling-card sign-off).

---

### 5.3 Live Card Generator (`.github/scripts/stats-card.mjs`) & Workflow (`.github/workflows/profile.yml`)

- **`.github/scripts/stats-card.mjs`:**
  - Extend the existing GraphQL query to fetch `forkCount` on `repositories(ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, first: 100)` alongside `stargazerCount`, `followers`, and `contributionCalendar` (with `date` and `contributionCount` per `contributionDay` so current streak, longest streak, and streak date ranges are calculated deterministically).
  - Support `OUT_DIR` (default `dist`) and generate all three live SVGs in one run:
    - `dist/stat-bar.svg`
    - `dist/contributions.svg`
    - `dist/streak.svg`
  - Keep `STATS_MOCK=1` working locally with realistic mock data for all 3 cards so everything can be verified offline without a GitHub token.
- **`.github/workflows/profile.yml`:**
  - Keep `cron: "0 */12 * * *"`, `workflow_dispatch`, and `push` on `main` (`paths: [".github/**"]`).
  - Run `node .github/scripts/stats-card.mjs` with `OUT_DIR: dist`.
  - Remove the `Platane/snk@v3` contribution snake step (no longer used in the P5 redesign).
  - Publish `dist` to the `output` branch via `crazy-max/ghaction-github-pages@v4`.

---

## 6. What's Left to the Builder

- Exact SVG path coordinates, halftone dot positions, star/sparkle flourishes, and CSS `@keyframes` timings in `assets/hero.svg`, `assets/emblem.svg`, `assets/dagger.svg`, `assets/featured-automa.svg`, `assets/ribbons/contributions.svg`, and `assets/ribbons/tech-stack.svg`.
- Exact streak calculation edge cases in `stats-card.mjs` (e.g., handling today having 0 contributions yet while yesterday had >= 1 so an active streak doesn't falsely drop to 0 before the day ends in UTC/IST).
- Verifying all generated and static SVGs parse cleanly as valid XML and render cleanly with `STATS_MOCK=1 node .github/scripts/stats-card.mjs`.
