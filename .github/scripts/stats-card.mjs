// Generates Persona 5 ("Phantom Builder") live GitHub profile SVGs:
//   - stat-bar.svg       (760x54)   STARS / FORKS / FOLLOWERS
//   - contributions.svg  (1200x340) 20-week crimson spline activity chart
//   - streak.svg         (560x185)  Total / Current / Longest streak card
//
// Runs in GitHub Actions with GITHUB_TOKEN; zero external dependencies.
// Local mock preview: STATS_MOCK=1 OUT_DIR=/tmp/p5-dist node .github/scripts/stats-card.mjs
import { writeFileSync, mkdirSync } from "node:fs";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

const USER = process.env.GH_USER || "arg0506";
const OUT_DIR = process.env.OUT_DIR || "dist";
const TOKEN = process.env.GITHUB_TOKEN;

const C = {
  crimson: "#E60012",
  bright: "#FF1A2B",
  black: "#050507",
  ink: "#0A0A0D",
  surface: "#141418",
  grid: "#242936",
  white: "#FFFFFF",
  muted: "#9EA7B3",
};

const SANS = "-apple-system, BlinkMacSystemFont, 'Segoe UI', Helvetica, Arial, sans-serif";
const MONO = "'JetBrains Mono', 'SFMono-Regular', Menlo, Consolas, monospace";

const QUERY = `query($login: String!) {
  user(login: $login) {
    followers { totalCount }
    repositories(ownerAffiliations: OWNER, isFork: false, privacy: PUBLIC, first: 100) {
      totalCount
      nodes {
        stargazerCount
        forkCount
      }
    }
    contributionsCollection {
      contributionCalendar {
        totalContributions
        weeks {
          contributionDays {
            date
            contributionCount
          }
        }
      }
    }
  }
}`;

const esc = (s) => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");
const fmt = (n) => (n >= 10000 ? (n / 1000).toFixed(1).replace(/\.0$/, "") + "k" : n.toLocaleString("en-US"));

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
function fmtDate(iso) {
  if (!iso) return "";
  const [y, m, d] = iso.split("-").map(Number);
  if (!y || !m || !d) return iso;
  return `${MONTHS[m - 1]} ${d}, ${y}`;
}

function fmtSpan(start, end) {
  if (!start) return "No streak yet";
  if (start === end || !end) return fmtDate(start);
  return `${fmtDate(start)} - ${fmtDate(end)}`;
}

/**
 * Compute contribution totals, longest streak, and active current streak.
 * When `todayIso` has 0 contributions so far, preserves an active streak ending yesterday.
 */
export function computeStreaks(weeks = [], todayIso = new Date().toISOString().slice(0, 10)) {
  const days = weeks
    .flatMap((w) => (w && w.contributionDays) || [])
    .filter((d) => d && d.date && (!todayIso || d.date <= todayIso))
    .map((d) => ({ date: d.date, contributionCount: Number(d.contributionCount) || 0 }))
    .sort((a, b) => a.date.localeCompare(b.date));

  if (days.length === 0) {
    return {
      total: 0,
      current: 0,
      currentStart: null,
      currentEnd: null,
      longest: 0,
      longestStart: null,
      longestEnd: null,
      rangeStart: null,
      rangeEnd: null,
    };
  }

  let total = 0;
  let longest = 0;
  let longestStart = null;
  let longestEnd = null;
  let run = 0;
  let runStart = null;

  for (const day of days) {
    total += day.contributionCount;
    if (day.contributionCount > 0) {
      if (run === 0) runStart = day.date;
      run += 1;
      if (run > longest) {
        longest = run;
        longestStart = runStart;
        longestEnd = day.date;
      }
    } else {
      run = 0;
      runStart = null;
    }
  }

  // Active streak may end today, or yesterday if today still has 0 contributions.
  let endIdx = days.length - 1;
  if (days[endIdx].contributionCount === 0 && endIdx > 0 && days[endIdx].date === todayIso) {
    endIdx -= 1;
  }

  let current = 0;
  let currentStart = null;
  let currentEnd = null;
  if (days[endIdx].contributionCount > 0) {
    currentEnd = days[endIdx].date;
    for (let i = endIdx; i >= 0 && days[i].contributionCount > 0; i--) {
      current += 1;
      currentStart = days[i].date;
    }
  }

  return {
    total,
    current,
    currentStart,
    currentEnd,
    longest,
    longestStart,
    longestEnd,
    rangeStart: days[0].date,
    rangeEnd: days[days.length - 1].date,
  };
}

/** Build deterministic mock GitHub data matching GraphQL schema for local tests & previews. */
export function buildMockUser() {
  const start = new Date("2025-12-01T00:00:00Z");
  const weeks = [];
  for (let w = 0; w < 52; w++) {
    const contributionDays = [];
    for (let d = 0; d < 7; d++) {
      const dt = new Date(start.getTime() + (w * 7 + d) * 86400000);
      const iso = dt.toISOString().slice(0, 10);
      const wave = w === 49 ? 8 : Math.max(0, Math.round(2 + 2.5 * Math.sin(w / 2.2) + Math.cos(d * 1.4)));
      contributionDays.push({ date: iso, contributionCount: w < 51 || d < 5 ? wave : 0 });
    }
    weeks.push({ contributionDays });
  }
  return {
    followers: { totalCount: 32 },
    repositories: {
      totalCount: 24,
      nodes: [
        { stargazerCount: 18, forkCount: 3 },
        { stargazerCount: 11, forkCount: 1 },
      ],
    },
    contributionsCollection: {
      contributionCalendar: { totalContributions: 573, weeks },
    },
  };
}

const SVG_BASE_STYLE = `
.sans{font-family:${SANS}}
.mono{font-family:${MONO};letter-spacing:.1em;text-transform:uppercase}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
`;

/** Render angular Persona 5 top stat bar (STARS / FORKS / FOLLOWERS). */
export function renderStatBar(user, userLogin = USER) {
  const W = 760;
  const H = 54;
  const repos = user?.repositories?.nodes || [];
  const stars = repos.reduce((sum, r) => sum + (Number(r?.stargazerCount) || 0), 0);
  const forks = repos.reduce((sum, r) => sum + (Number(r?.forkCount) || 0), 0);
  const followers = Number(user?.followers?.totalCount) || 0;

  const pills = [
    { icon: "★", label: "STARS", val: fmt(stars), x: 20, w: 224 },
    { icon: "⑂", label: "FORKS", val: fmt(forks), x: 268, w: 224 },
    { icon: "◈", label: "FOLLOWERS", val: fmt(followers), x: 516, w: 224 },
  ];

  const out = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img">`,
    `<title>GitHub stats bar for ${esc(userLogin)}</title>`,
    `<defs><style>${SVG_BASE_STYLE}
.pop{animation:pop .5s ease both}@keyframes pop{from{opacity:0;transform:translateY(4px)}to{opacity:1;transform:none}}
</style></defs>`,
  ];

  pills.forEach((p, idx) => {
    const labelW = 148;
    const valW = p.w - labelW;
    out.push(`<g class="pop" style="animation-delay:${(idx * 0.1).toFixed(2)}s">`);
    out.push(`<polygon points="${p.x + 6},8 ${p.x + p.w},8 ${p.x + p.w - 6},46 ${p.x},46" fill="${C.ink}" stroke="${C.grid}" stroke-width="1.5"/>`);
    out.push(`<polygon points="${p.x + 6},8 ${p.x + labelW},8 ${p.x + labelW - 6},46 ${p.x},46" fill="${C.crimson}"/>`);
    out.push(`<text x="${p.x + labelW / 2 - 2}" y="31" class="mono" font-size="11.5" font-weight="800" fill="${C.white}" text-anchor="middle">${p.icon} ${p.label}</text>`);
    out.push(`<text x="${p.x + labelW + valW / 2 - 2}" y="32" class="sans" font-size="15" font-weight="800" fill="${C.white}" text-anchor="middle">${esc(p.val)}</text>`);
    out.push(`</g>`);
  });

  out.push(`</svg>`);
  return out.join("\n");
}

/** Render 20-week crimson spline activity graph matching the Persona 5 reference. */
export function renderContributions(user, userLogin = USER) {
  const W = 1200;
  const H = 340;
  const rawWeeks = (user?.contributionsCollection?.contributionCalendar?.weeks || []).filter(Boolean).slice(-20);
  const weekly = rawWeeks.length
    ? rawWeeks.map((w) => (w.contributionDays || []).reduce((s, d) => s + (Number(d?.contributionCount) || 0), 0))
    : [0];

  const x0 = 84;
  const x1 = 1144;
  const y0 = 78;
  const y1 = 278;
  const max = Math.max(1, ...weekly);
  const denom = Math.max(1, weekly.length - 1);

  const pts = weekly.map((v, i) => [
    x0 + ((x1 - x0) * i) / denom,
    y1 - ((y1 - y0) * v) / max,
  ]);

  let line = `M${pts[0][0].toFixed(1)},${pts[0][1].toFixed(1)}`;
  for (let i = 1; i < pts.length; i++) {
    const [px, py] = pts[i - 1];
    const [x, y] = pts[i];
    const mx = (px + x) / 2;
    line += ` C${mx.toFixed(1)},${py.toFixed(1)} ${mx.toFixed(1)},${y.toFixed(1)} ${x.toFixed(1)},${y.toFixed(1)}`;
  }
  const area = pts.length > 1 ? `${line} L${x1},${y1} L${x0},${y1}Z` : "";

  const peakVal = Math.max(...weekly);
  const peakIdx = weekly.indexOf(peakVal);
  const [bx, by] = pts[peakIdx];
  const peakAnchor = bx > x1 - 90 ? "end" : bx < x0 + 90 ? "start" : "middle";

  const out = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img">`,
    `<title>Contribution activity graph for ${esc(userLogin)}</title>`,
    `<defs><style>${SVG_BASE_STYLE}
.draw{stroke-dasharray:1;stroke-dashoffset:1;animation:dw 1.8s ease-out .2s forwards}@keyframes dw{to{stroke-dashoffset:0}}
.fade{animation:fd 1.2s ease .6s both}@keyframes fd{from{opacity:0}to{opacity:1}}
.ping{animation:pg 2.2s ease-out infinite}@keyframes pg{0%{r:5;opacity:.9}100%{r:16;opacity:0}}
</style>
<linearGradient id="cfill" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.crimson}" stop-opacity=".42"/><stop offset="1" stop-color="${C.crimson}" stop-opacity=".02"/></linearGradient>
</defs>`,
    `<rect width="${W}" height="${H}" rx="12" fill="${C.ink}" stroke="${C.grid}" stroke-width="1.5"/>`,
    `<rect x="0" y="0" width="${W}" height="4" rx="2" fill="${C.crimson}"/>`,
    `<text x="${W / 2}" y="42" class="sans" font-size="14" font-weight="700" fill="${C.white}" text-anchor="middle">${esc(userLogin)}'s Contribution Graph · Last ${weekly.length} Weeks</text>`,
  ];

  // Dashed horizontal gridlines and Y labels
  for (let k = 0; k <= 4; k++) {
    const gy = y0 + ((y1 - y0) * k) / 4;
    const tick = Math.round(max * (1 - k / 4));
    out.push(`<line x1="${x0}" y1="${gy.toFixed(1)}" x2="${x1}" y2="${gy.toFixed(1)}" stroke="${C.grid}" stroke-dasharray="3 5"/>`);
    out.push(`<text x="${x0 - 14}" y="${(gy + 4).toFixed(1)}" class="mono" font-size="10" fill="${C.muted}" text-anchor="end">${tick}</text>`);
  }

  // Vertical dashed gridlines at each data column
  pts.forEach(([px], idx) => {
    if (idx % 2 === 0 || idx === pts.length - 1) {
      out.push(`<line x1="${px.toFixed(1)}" y1="${y0}" x2="${px.toFixed(1)}" y2="${y1}" stroke="${C.grid}" stroke-opacity=".55" stroke-dasharray="3 5"/>`);
    }
  });

  if (area) out.push(`<path d="${area}" fill="url(#cfill)" class="fade"/>`);
  out.push(`<path d="${line}" pathLength="1" fill="none" stroke="${C.crimson}" stroke-width="2.6" stroke-linecap="round" class="draw"/>`);

  pts.forEach(([px, py]) => {
    out.push(`<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="4.2" fill="${C.white}" stroke="${C.crimson}" stroke-width="2" class="fade"/>`);
  });

  out.push(`<g class="fade">`);
  out.push(`<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="5" fill="${C.bright}"/>`);
  out.push(`<circle cx="${bx.toFixed(1)}" cy="${by.toFixed(1)}" r="5" fill="none" stroke="${C.crimson}" stroke-width="2" class="ping"/>`);
  out.push(`<text x="${bx.toFixed(1)}" y="${(by - 14).toFixed(1)}" class="mono" font-size="10.5" font-weight="700" fill="${C.bright}" text-anchor="${peakAnchor}">PEAK · ${peakVal}</text>`);
  out.push(`</g>`);

  out.push(`<text x="${x0}" y="312" class="mono" font-size="10" fill="${C.muted}">${weekly.length}W AGO</text>`);
  out.push(`<text x="${x1}" y="312" class="mono" font-size="10" font-weight="700" fill="${C.crimson}" text-anchor="end">NOW</text>`);
  out.push(`</svg>`);
  return out.join("\n");
}

/** Render 3-column Persona 5 Streak & Contributions card (560x185). */
export function renderStreak(user, userLogin = USER, todayIso = new Date().toISOString().slice(0, 10)) {
  const W = 560;
  const H = 185;
  const weeks = user?.contributionsCollection?.contributionCalendar?.weeks || [];
  const streaks = computeStreaks(weeks, todayIso);
  const calTotal = user?.contributionsCollection?.contributionCalendar?.totalContributions;
  const totalDisplay = typeof calTotal === "number" ? calTotal : streaks.total;

  const out = [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}" role="img">`,
    `<title>GitHub streak stats for ${esc(userLogin)}</title>`,
    `<defs><style>${SVG_BASE_STYLE}
.ring{stroke-dasharray:210;stroke-dashoffset:210;animation:rg 1.2s ease-out .2s forwards}@keyframes rg{to{stroke-dashoffset:0}}
</style></defs>`,
    `<rect width="${W}" height="${H}" rx="10" fill="${C.ink}" stroke="${C.grid}" stroke-width="1.5"/>`,
    `<line x1="186" y1="22" x2="186" y2="163" stroke="${C.grid}" stroke-width="1.2"/>`,
    `<line x1="374" y1="22" x2="374" y2="163" stroke="${C.grid}" stroke-width="1.2"/>`,

    // Column 1: Total Contributions
    `<text x="93" y="76" class="sans" font-size="30" font-weight="800" fill="${C.white}" text-anchor="middle">${esc(fmt(totalDisplay))}</text>`,
    `<text x="93" y="108" class="mono" font-size="10" font-weight="700" fill="${C.white}" text-anchor="middle">TOTAL CONTRIBUTIONS</text>`,
    `<text x="93" y="132" class="sans" font-size="10.5" fill="${C.muted}" text-anchor="middle">${esc(fmtSpan(streaks.rangeStart, streaks.rangeEnd))}</text>`,

    // Column 2: Current Streak with crimson ring + flame mark
    `<circle cx="280" cy="66" r="32" fill="none" stroke="${C.grid}" stroke-width="4"/>`,
    `<circle cx="280" cy="66" r="32" fill="none" stroke="${C.crimson}" stroke-width="4.5" stroke-linecap="round" transform="rotate(-90 280 66)" class="ring"/>`,
    `<circle cx="280" cy="34" r="8" fill="${C.ink}"/>`,
    `<path d="M280,24 C284,29 285,33 282,37 C280,39 278,39 276,37 C274,34 276,29 280,24Z" fill="${C.crimson}"/>`,
    `<text x="280" y="76" class="sans" font-size="28" font-weight="800" fill="${C.white}" text-anchor="middle">${esc(fmt(streaks.current))}</text>`,
    `<text x="280" y="122" class="mono" font-size="10.5" font-weight="800" fill="${C.crimson}" text-anchor="middle">CURRENT STREAK</text>`,
    `<text x="280" y="144" class="sans" font-size="10.5" fill="${C.muted}" text-anchor="middle">${esc(streaks.current > 0 ? fmtSpan(streaks.currentStart, streaks.currentEnd) : "Start a streak today")}</text>`,

    // Column 3: Longest Streak
    `<text x="467" y="76" class="sans" font-size="30" font-weight="800" fill="${C.white}" text-anchor="middle">${esc(fmt(streaks.longest))}</text>`,
    `<text x="467" y="108" class="mono" font-size="10" font-weight="700" fill="${C.white}" text-anchor="middle">LONGEST STREAK</text>`,
    `<text x="467" y="132" class="sans" font-size="10.5" fill="${C.muted}" text-anchor="middle">${esc(fmtSpan(streaks.longestStart, streaks.longestEnd))}</text>`,

    `</svg>`,
  ];
  return out.join("\n");
}

async function fetchData() {
  if (process.env.STATS_MOCK) return buildMockUser();
  if (!TOKEN) throw new Error("GITHUB_TOKEN is not set");
  const res = await fetch("https://api.github.com/graphql", {
    method: "POST",
    headers: {
      Authorization: `bearer ${TOKEN}`,
      "Content-Type": "application/json",
      "User-Agent": "arg0506-p5-stats",
    },
    body: JSON.stringify({ query: QUERY, variables: { login: USER } }),
  });
  const json = await res.json();
  if (json.errors || !json.data?.user) throw new Error(JSON.stringify(json.errors || json));
  return json.data.user;
}

async function main() {
  const user = await fetchData();
  mkdirSync(OUT_DIR, { recursive: true });
  const outputs = [
    ["stat-bar.svg", renderStatBar(user, USER)],
    ["contributions.svg", renderContributions(user, USER)],
    ["streak.svg", renderStreak(user, USER)],
  ];
  for (const [name, svg] of outputs) {
    const dest = join(OUT_DIR, name);
    writeFileSync(dest, svg);
    console.log(`wrote ${dest}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  await main();
}
