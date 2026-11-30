# Persona 5 GitHub Profile Redesign Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the Vol. 02 "Kolkata night" profile with a Persona 5 ("Phantom Builder") GitHub profile README, custom P5 vector artwork, and self-generated live stats/streak/activity SVGs.

**Architecture:** Native GitHub Markdown (`README.md`) handles layout structure, flowing bio, `[!CAUTION]` callout, action badges, tech icons, and collapsed project archive. Custom P5 SVGs under `assets/` provide high-contrast crimson/black/white vector artwork, while `.github/scripts/stats-card.mjs` generates `dist/stat-bar.svg`, `dist/contributions.svg`, and `dist/streak.svg` every 12h via GitHub Actions.

**Tech Stack:** GitHub Flavored Markdown + HTML layout tables, Pure CSS-animated SVG (no JS, system font stacks + vector paths), Node.js 20+ ESM (`node:fs`, `node:path`, `node:test`), GitHub GraphQL API, GitHub Actions.

**Spec:** `docs/superpowers/specs/2026-11-30-persona5-profile-redesign-design.md`

## Global Constraints

- Palette: Crimson Red `#E60012`, Bright Accent `#FF1A2B`, Pitch Black `#050507` / `#0A0A0D`, GitHub Dark `#0D1117`, Stark White `#FFFFFF`, Muted Slate `#9EA7B3`.
- GitHub `<img>` SVG compatibility: zero `<script>` elements, zero external `@import`/`@font-face` font URLs, and every animated SVG must include `@media (prefers-reduced-motion: reduce){*{animation:none!important}}`.
- Zero external npm dependencies in `.github/scripts/stats-card.mjs` (runs directly on `node:20` in Actions).
- Zero third-party stats/graph image services (`streak-stats.demolab.com`, `github-readme-activity-graph`, `Platane/snk`).
- Only verified personal facts, roles, links, and project entries from the existing `README.md` may appear.

## Review Focus

- **Midnight / pre-commit streak boundary:** When today's `contributionCount === 0` and yesterday had `>= 1`, `computeStreaks` must keep the active current streak ending yesterday instead of resetting to `0`.
- **All-zero contribution calendar:** When all 52 weeks have `0` contributions, `renderContributions` must guard the Y-axis divisor (`Math.max(1, max)`) so no `NaN` or `Infinity` coordinates appear in SVG paths.
- **Malformed/empty repo nodes or XML special chars:** `renderStatBar` and `renderStreak` must handle empty `repositories.nodes` (`0` stars, `0` forks) and XML-escape (`&`, `<`, `>`) any dynamic text.
- **SVG safety & motion accessibility:** Every static and generated SVG must parse cleanly without unescaped `&`, contain no `<script>`, and declare `prefers-reduced-motion`.
- **No dangling Vol. 02 assets or broken `README.md` paths:** Every `./assets/...` path referenced in `README.md` must exist on disk, and all 21 Vol. 02 SVG files must be deleted.

---

### Task 1: Live Stats Generator, Streak Calculator & Workflow

**Files:**
- Modify: `.github/scripts/stats-card.mjs`
- Create: `.github/scripts/stats-card.test.mjs`
- Modify: `.github/workflows/profile.yml`

**Interfaces:**
- Produces (exported from `.github/scripts/stats-card.mjs` for testing & CLI):
  - `computeStreaks(weeks: Array<{ contributionDays: Array<{ date: string, contributionCount: number }> }>, todayIso?: string) -> { total: number, current: number, currentStart: string|null, currentEnd: string|null, longest: number, longestStart: string|null, longestEnd: string|null, rangeStart: string|null, rangeEnd: string|null }`
  - `renderStatBar(user: GitHubUser, userLogin?: string) -> string` (`760×54` SVG)
  - `renderContributions(user: GitHubUser, userLogin?: string) -> string` (`1200×340` SVG, last 20 weeks)
  - `renderStreak(user: GitHubUser, userLogin?: string, todayIso?: string) -> string` (`560×185` SVG)
  - `buildMockUser() -> GitHubUser`
  - CLI entrypoint (`if (import.meta.url === pathToFileURL(process.argv[1]).href)`): writes `stat-bar.svg`, `contributions.svg`, and `streak.svg` into `process.env.OUT_DIR || "dist"`.

- [ ] **Step 1: Write the failing test suite in `.github/scripts/stats-card.test.mjs`**

```js
import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { computeStreaks, renderStatBar, renderContributions, renderStreak, buildMockUser } from "./stats-card.mjs";

function makeWeeks(days) {
  const weeks = [];
  for (let i = 0; i < days.length; i += 7) {
    weeks.push({ contributionDays: days.slice(i, i + 7) });
  }
  return weeks;
}

describe("computeStreaks", () => {
  it("preserves active streak ending yesterday when today has 0 contributions", () => {
    const weeks = makeWeeks([
      { date: "2026-11-27", contributionCount: 2 },
      { date: "2026-11-28", contributionCount: 4 },
      { date: "2026-11-29", contributionCount: 1 },
      { date: "2026-11-30", contributionCount: 0 },
    ]);
    const res = computeStreaks(weeks, "2026-11-30");
    assert.equal(res.current, 3);
    assert.equal(res.currentStart, "2026-11-27");
    assert.equal(res.currentEnd, "2026-11-29");
    assert.equal(res.longest, 3);
    assert.equal(res.total, 7);
  });

  it("resets current streak to 0 when both today and yesterday are 0", () => {
    const weeks = makeWeeks([
      { date: "2026-11-26", contributionCount: 3 },
      { date: "2026-11-27", contributionCount: 5 },
      { date: "2026-11-28", contributionCount: 0 },
      { date: "2026-11-29", contributionCount: 0 },
      { date: "2026-11-30", contributionCount: 0 },
    ]);
    const res = computeStreaks(weeks, "2026-11-30");
    assert.equal(res.current, 0);
    assert.equal(res.longest, 2);
    assert.equal(res.longestStart, "2026-11-26");
    assert.equal(res.longestEnd, "2026-11-27");
  });
});

describe("SVG renderers", () => {
  it("renders valid stat-bar, contributions, and streak SVGs from mock data", () => {
    const user = buildMockUser();
    const bar = renderStatBar(user, "arg0506");
    const contrib = renderContributions(user, "arg0506");
    const streak = renderStreak(user, "arg0506", "2026-11-30");

    for (const svg of [bar, contrib, streak]) {
      assert.match(svg, /^<svg[^>]+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
      assert.match(svg, /<\/svg>$/);
      assert.ok(!svg.includes("<script"), "must not contain <script>");
      assert.ok(svg.includes("prefers-reduced-motion"), "must respect reduced motion");
      assert.ok(!svg.includes("NaN"), "must not contain NaN coordinates");
      assert.ok(svg.includes("#E60012"), "must use P5 crimson palette");
    }
    assert.ok(bar.includes("STARS") && bar.includes("FORKS") && bar.includes("FOLLOWERS"));
    assert.ok(contrib.includes("PEAK"));
    assert.ok(streak.includes("CURRENT STREAK") && streak.includes("LONGEST STREAK"));
  });

  it("handles zero repositories and all-zero contributions without NaN", () => {
    const zeroWeeks = Array.from({ length: 20 }, (_, w) => ({
      contributionDays: Array.from({ length: 7 }, (_, d) => ({
        date: `2026-07-${String((w * 7 + d) % 28 + 1).padStart(2, "0")}`,
        contributionCount: 0,
      })),
    }));
    const emptyUser = {
      followers: { totalCount: 0 },
      repositories: { totalCount: 0, nodes: [] },
      contributionsCollection: {
        contributionCalendar: { totalContributions: 0, weeks: zeroWeeks },
      },
    };
    const bar = renderStatBar(emptyUser, "a&b<c>");
    const contrib = renderContributions(emptyUser, "arg0506");
    const streak = renderStreak(emptyUser, "arg0506", "2026-11-30");

    assert.ok(bar.includes("a&amp;b&lt;c&gt;"));
    assert.ok(!contrib.includes("NaN") && !contrib.includes("Infinity"));
    assert.ok(!streak.includes("NaN"));
  });
});
```

- [ ] **Step 2: Run test to verify it fails**

Run: `node --test /home/Argha/Projects/arg0506/.github/scripts/stats-card.test.mjs`
Expected: FAIL with missing exported symbols (`computeStreaks`, `renderStatBar`, etc.).

- [ ] **Step 3: Refactor `.github/scripts/stats-card.mjs` to implement the P5 cards and exports**

Implement in `.github/scripts/stats-card.mjs`:
- Update `QUERY` to request `forkCount` alongside `stargazerCount` on `repositories.nodes` and `date` alongside `contributionCount` on `contributionCalendar.weeks.contributionDays`.
- Implement `computeStreaks(weeks, todayIso)` flattening `weeks` sorted chronologically by `date`, calculating `total`, `longest` (and `longestStart`/`longestEnd`), and `current` (if last day `<= todayIso` has count `> 0`, walk backwards from it; else if yesterday has count `> 0`, walk backwards from yesterday; else `0`).
- Implement `renderStatBar(user, userLogin)` returning a `760×54` SVG with 3 angular P5 badges (`★ STARS`, `⑂ FORKS`, `FOLLOWERS`) in `#E60012` label + `#0A0A0D` value boxes.
- Implement `renderContributions(user, userLogin)` plotting the **last 20 weeks** of weekly contribution totals on a `1200×340` `#0A0A0D` canvas with dashed `#242936` gridlines, smooth cubic Bezier `#E60012` curve, translucent crimson area fill, white-cored `#E60012` nodes on every week point, and a `PEAK · <max>` badge.
- Implement `renderStreak(user, userLogin, todayIso)` returning a `560×185` `#0A0A0D` 3-column card: Left = Total Contributions + date span; Center = `#E60012` circular ring + flame mark + Current Streak + date span; Right = Longest Streak + date span.
- Guard CLI execution with `import.meta.url === pathToFileURL(process.argv[1]).href` so importing in tests has no side effects, and write `stat-bar.svg`, `contributions.svg`, and `streak.svg` to `OUT_DIR` (default `"dist"`).

- [ ] **Step 4: Run unit tests and mock CLI execution**

Run: `node --test /home/Argha/Projects/arg0506/.github/scripts/stats-card.test.mjs && STATS_MOCK=1 OUT_DIR=/tmp/p5-dist node /home/Argha/Projects/arg0506/.github/scripts/stats-card.mjs && ls -la /tmp/p5-dist`
Expected: All tests PASS and `/tmp/p5-dist/` contains `stat-bar.svg`, `contributions.svg`, and `streak.svg`.

- [ ] **Step 5: Update `.github/workflows/profile.yml`**

Update `.github/workflows/profile.yml` to set `OUT_DIR: dist` on the `Stats card` step, remove `continue-on-error: true` (so a failed stats run cannot publish an empty `dist` over the `output` branch), remove the `Platane/snk@v3` `Contribution snake` step completely, and update header comments to reflect the Persona 5 cards (`stat-bar.svg`, `contributions.svg`, `streak.svg`).

- [ ] **Step 6: Commit Task 1**

```bash
git -C /home/Argha/Projects/arg0506 add .github/scripts/stats-card.mjs .github/scripts/stats-card.test.mjs .github/workflows/profile.yml
git -C /home/Argha/Projects/arg0506 commit -m "feat: replace stats generator and workflow with Persona 5 live cards"
```

---

### Task 2: Persona 5 Static SVG Art & Legacy Vol. 02 Cleanup

**Files:**
- Create: `assets/hero.svg` (`1200×300`)
- Create: `assets/emblem.svg` (`320×340`)
- Create: `assets/dagger.svg` (`160×160`)
- Create: `assets/ribbons/contributions.svg` (`460×64`)
- Create: `assets/ribbons/tech-stack.svg` (`360×64`)
- Create: `assets/featured-automa.svg` (`560×185`)
- Delete: `assets/about.svg`, `assets/divider.svg`, `assets/footer.svg`, `assets/journey.svg`, `assets/offclock.svg`, `assets/toolkit.svg`, `assets/tracks.svg`, `assets/sections/*.svg`, `assets/projects/*.svg`

**Interfaces:**
- Produces static SVG paths consumed directly by `README.md` (`./assets/hero.svg`, `./assets/emblem.svg`, `./assets/dagger.svg`, `./assets/ribbons/contributions.svg`, `./assets/ribbons/tech-stack.svg`, `./assets/featured-automa.svg`).

- [ ] **Step 1: Delete all legacy Vol. 02 SVG files**

Remove the 21 Vol. 02 assets (`about.svg`, `divider.svg`, `footer.svg`, `journey.svg`, `offclock.svg`, `toolkit.svg`, `tracks.svg`, `assets/sections/`, `assets/projects/`).

- [ ] **Step 2: Author `assets/hero.svg` (`1200×300`)**

Create the crimson (`#E60012`) Persona 5 hero banner with:
- Halftone/speedline geometric accents and angled black/white framing stripes.
- P5 ransom-note cutout letters spelling **`ARPAN`** (alternating black/white tilted tiles) + skewed black ribbon **`AI ENGINEER · WEB3 · FULL-STACK`** + **`@ARG0506`** callsign.
- Right side: Original high-contrast monochrome manga-inspired Phantom Thief character vector silhouette (sharp collar, mask, expressive cel-shaded hair/highlights) paired with an `A5` / Phantom crest emblem.
- Pure CSS animations (subtle speedline/star shimmer) + `prefers-reduced-motion` guard.

- [ ] **Step 3: Author `assets/emblem.svg` (`320×340`) and `assets/dagger.svg` (`160×160`)**

- `assets/emblem.svg`: Stylized Phantom Thieves top-hat & flame/circuit mask crest in `#E60012`, `#050507`, `#FFFFFF` with subtle float (`translateY`) animation and `prefers-reduced-motion`.
- `assets/dagger.svg`: Tilted monochrome inked P5 dagger/knife silhouette with subtle CSS gleam and `prefers-reduced-motion`.

- [ ] **Step 4: Author `assets/ribbons/contributions.svg` (`460×64`), `assets/ribbons/tech-stack.svg` (`360×64`), and `assets/featured-automa.svg` (`560×185`)**

- `assets/ribbons/contributions.svg` & `assets/ribbons/tech-stack.svg`: Jagged black speech/cutout comic banners with crimson slash accents and tilted P5 ransom-note lettering (`MY CONTRIBUTIONS` and `MY TECH STACK`).
- `assets/featured-automa.svg`: Bright `#E60012` calling card with repo/card icon, **`Automa`** headline, 2-line description (*"Programmable money for autonomous AI agents — wallets, spend policies & human-set controls in one layer."*), and bottom tags (`AI AGENTS · WEB3 · FOUNDER`) + `↗`.

- [ ] **Step 5: Validate all static SVGs**

Run:
```bash
node -e '
const fs = require("node:fs");
const files = ["assets/hero.svg","assets/emblem.svg","assets/dagger.svg","assets/ribbons/contributions.svg","assets/ribbons/tech-stack.svg","assets/featured-automa.svg"];
for (const f of files) {
  const s = fs.readFileSync("/home/Argha/Projects/arg0506/" + f, "utf8");
  if (!s.includes("xmlns=\"http://www.w3.org/2000/svg\"") || !s.trim().endsWith("</svg>")) throw new Error("Invalid SVG: " + f);
  if (s.includes("<script") || /@import|@font-face/.test(s)) throw new Error("Disallowed script/font in: " + f);
  if (!s.includes("prefers-reduced-motion")) throw new Error("Missing prefers-reduced-motion in: " + f);
}
console.log("Validated", files.length, "SVGs");
'
```
Expected: `Validated 6 SVGs` and zero leftover Vol. 02 files under `assets/`.

- [ ] **Step 6: Commit Task 2**

```bash
git -C /home/Argha/Projects/arg0506 add -A assets/
git -C /home/Argha/Projects/arg0506 commit -m "feat: add Persona 5 vector artwork and remove Vol. 02 assets"
```

---

### Task 3: Rewrite `README.md` & End-to-End Verification

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: `./assets/hero.svg`, `./assets/emblem.svg`, `./assets/dagger.svg`, `./assets/ribbons/contributions.svg`, `./assets/ribbons/tech-stack.svg`, `./assets/featured-automa.svg`, and `https://raw.githubusercontent.com/arg0506/arg0506/output/{stat-bar,contributions,streak}.svg`.

- [ ] **Step 1: Rewrite `README.md` following the exact 8-part P5 layout**

Write `README.md` with:
1. Hero (`./assets/hero.svg`) linking to `https://arpanroy05.vercel.app/`
2. Live stat strip (`output/stat-bar.svg`)
3. `<img src="./assets/emblem.svg" align="left" width="280" .../>` + `<h3 align="right">Who Am I?</h3>` + verified 3-paragraph bio with inline backticks + `<br clear="both"/>`
4. Centered `You can Click here` + crimson `for-the-badge` shields for Portfolio, Resume, LinkedIn, X, Gmail
5. `<img src="./assets/dagger.svg" align="right" width="130" .../>` + `> [!CAUTION]` calling-card callout + `<br clear="both"/>`
6. Centered `./assets/ribbons/contributions.svg` + `output/contributions.svg`
7. 2-column `<table width="100%">` (`valign="top"`, 50%/50%): Left = `./assets/ribbons/tech-stack.svg` + `skillicons.dev` (`perline=6`); Right = `./assets/featured-automa.svg` (linked to `https://arpanroy05.vercel.app/`) + `output/streak.svg`
8. Collapsed `<details>` archive table for the 16 other projects (`Nundina Finance`, `Voxis`, `DevPulse`, `Vertex`, `Monad Arena`, `BidForge`, `Orion`, `Flowpilot`, `Qilo`, `Nutri-Mind`, `Kairo`, `Nundina Express`, `KrishiMitra`, `SurChain`, `CarbonLens AI`, `Portfolio v1`) + minimal 1-line Kolkata footer.

- [ ] **Step 2: Run full repository verification**

Verify with a single check command:
1. `node --test .github/scripts/stats-card.test.mjs` passes
2. `STATS_MOCK=1 OUT_DIR=/tmp/p5-dist node .github/scripts/stats-card.mjs` succeeds
3. Every `./assets/...` link in `README.md` resolves to an existing file on disk
4. No third-party `streak-stats.demolab.com` or `snake-alpona.svg` references remain in `README.md` or `.github/workflows/profile.yml`.

- [ ] **Step 3: Commit Task 3**

```bash
git -C /home/Argha/Projects/arg0506 add README.md
git -C /home/Argha/Projects/arg0506 commit -m "feat: redesign README with Persona 5 Phantom Builder layout"
```
