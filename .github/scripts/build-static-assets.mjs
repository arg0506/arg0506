// Generates Persona 5 ("Phantom Builder") static SVG assets under assets/:
//   - assets/ribbons/{targets,confidants,contributions,tech-stack,offclock,tracks}.svg
//   - assets/projects/{automa,nundina,voxis,devpulse,vertex,monad-arena}.svg
//   - assets/{tracks,journey,now-card,offclock,footer}.svg
//
// Run directly: node .github/scripts/build-static-assets.mjs
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const C = {
  crimson: "#E60012",
  crimsonDark: "#B8000E",
  bright: "#FF1A2B",
  black: "#050507",
  ink: "#0A0A0D",
  grid: "#242936",
  white: "#FFFFFF",
  muted: "#9EA7B3",
  darkMuted: "#444954",
};

const SANS = "-apple-system,BlinkMacSystemFont,'Segoe UI',Helvetica,Arial,sans-serif";
const MONO = "'JetBrains Mono','SFMono-Regular',Menlo,Consolas,monospace";
const RANSOM = "'Arial Black',Impact,'Segoe UI',sans-serif";
const BN = "'Noto Sans Bengali','Kohinoor Bangla','Bangla MN','Nirmala UI',sans-serif";

const BASE_CSS = `
.ransom{font-family:${RANSOM};font-weight:900}
.sans{font-family:${SANS}}
.mono{font-family:${MONO};letter-spacing:.12em;text-transform:uppercase}
.bn{font-family:${BN}}
.pulse{animation:pl 3.2s ease-in-out infinite}@keyframes pl{0%,100%{opacity:.84}50%{opacity:1}}
@media (prefers-reduced-motion: reduce){*{animation:none!important}}
`;

const esc = (s) =>
  String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");

function svgWrap(w, h, title, extraCss, body, vb = `0 0 ${w} ${h}`) {
  return [
    `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="${vb}" role="img">`,
    `<title>${esc(title)}</title>`,
    `<defs><style>${BASE_CSS}${extraCss}</style></defs>`,
    body,
    `</svg>`,
  ].join("\n");
}

/** Render alternating Persona 5 ransom-note tiles for uppercase ribbon/headline text. */
function ransomTiles(text, startX, y, tileH = 24, fontSize = 18) {
  const parts = [];
  let x = startX;
  const angles = [-4, 3, -3, 4, -2, 3];
  let idx = 0;

  for (const ch of text) {
    if (ch === " ") {
      x += 10;
      continue;
    }
    const tw = ch === "I" ? 14 : ch === "M" || ch === "W" ? 23 : 20;
    const rot = angles[idx % angles.length];
    const dy = idx % 2 === 0 ? -1 : 1;
    const mode = idx % 5;

    let bg = C.white;
    let fg = C.black;
    let stroke = "";
    if (mode === 1 || mode === 3) {
      bg = C.black;
      fg = C.white;
      stroke = ` stroke="${C.white}" stroke-width="1.4"`;
    } else if (mode === 4) {
      bg = C.crimson;
      fg = C.white;
    }

    parts.push(
      `<g transform="translate(${x},${y + dy}) rotate(${rot})">` +
        `<rect width="${tw}" height="${tileH}" fill="${bg}"${stroke}/>` +
        `<text x="${(tw / 2).toFixed(1)}" y="${tileH - 5}" class="ransom" font-size="${fontSize}" fill="${fg}" text-anchor="middle">${esc(ch)}</text>` +
        `</g>`
    );
    x += tw + 2;
    idx += 1;
  }
  return { svg: parts.join(""), totalWidth: x - startX };
}

/** Render jagged Persona 5 comic section ribbon with unclipped top badge. */
export function renderRibbon({ tag, title, width = 440 }) {
  const H = 68;
  const tiles = ransomTiles(title, 0, 0);
  const startX = Math.max(28, Math.round((width - tiles.totalWidth) / 2));
  const positioned = ransomTiles(title, startX, 24);
  const tagW = Math.max(66, tag.length * 8.4 + 22);

  const body = [
    `<polygon points="16,19 ${width - 12},12 ${width - 24},60 8,57" fill="${C.crimson}" class="pulse"/>`,
    `<polygon points="22,22 60,18 68,11 84,18 ${width - 56},14 ${width - 16},19 ${width - 36},38 ${width - 14},52 ${width - 58},56 80,58 64,63 54,56 14,52 32,38" fill="${C.white}" stroke="${C.black}" stroke-width="3"/>`,
    `<polygon points="28,25 ${width - 60},19 ${width - 26},23 ${width - 42},38 ${width - 26},49 ${width - 62},52 22,49 38,38" fill="${C.black}"/>`,
    `<g transform="translate(38,6) rotate(-4)">`,
    `  <rect width="${tagW.toFixed(0)}" height="16" fill="${C.white}" stroke="${C.black}" stroke-width="2"/>`,
    `  <text x="${(tagW / 2).toFixed(1)}" y="11.5" class="mono" font-size="8.5" font-weight="900" fill="${C.black}" text-anchor="middle">${esc(tag)}</text>`,
    `</g>`,
    positioned.svg,
  ].join("\n");

  return svgWrap(width, H, title, "", body);
}

const CARD_THEMES = {
  crimson: {
    bg: C.crimson,
    slash: C.black,
    slashOpacity: "0.14",
    corner: C.black,
    border: C.black,
    title: C.black,
    body: C.black,
    pillBg: C.black,
    pillFg: C.white,
    altPillBg: C.white,
    altPillFg: C.black,
    arrow: C.white,
    dot: "#050507",
  },
  black: {
    bg: C.ink,
    slash: C.crimson,
    slashOpacity: "0.9",
    corner: C.crimson,
    border: C.grid,
    title: C.white,
    body: C.muted,
    pillBg: C.crimson,
    pillFg: C.white,
    altPillBg: C.white,
    altPillFg: C.black,
    arrow: C.white,
    dot: "#E60012",
  },
  white: {
    bg: C.white,
    slash: C.crimson,
    slashOpacity: "0.16",
    corner: C.black,
    border: C.black,
    title: C.black,
    body: C.darkMuted,
    pillBg: C.black,
    pillFg: C.white,
    altPillBg: C.crimson,
    altPillFg: C.white,
    arrow: C.white,
    dot: "#050507",
  },
};

export const PROJECTS = [
  {
    slug: "automa",
    fig: "FIG. 01 · FOUNDER",
    name: "Automa",
    theme: "crimson",
    line1: "Programmable money for autonomous AI agents —",
    line2: "wallets, spend policies & human-set controls in one layer.",
    tags: ["AI AGENTS", "PAYMENTS", "WEB3"],
    motif: `<g transform="translate(476,120)" opacity="0.22"><path d="M0,-28 l24,10 v16 c0,16 -10,24 -24,30 c-14,-6 -24,-14 -24,-30 v-16z" fill="none" stroke="#050507" stroke-width="3.5"/><path d="M-9,0 l7,7 l14,-15" fill="none" stroke="#050507" stroke-width="3.5" stroke-linecap="round"/></g>`,
  },
  {
    slug: "nundina",
    fig: "FIG. 02 · GROWTH TEAM",
    name: "Nundina Finance",
    theme: "black",
    line1: "A private-credit secondary market — driving brand,",
    line2: "content, community & social for a Web3 credit product.",
    tags: ["DEFI", "GROWTH", "COMMUNITY"],
    motif: `<g transform="translate(478,128)" opacity="0.28"><rect x="-26" y="-8" width="12" height="28" fill="#E60012"/><rect x="-8" y="-20" width="12" height="40" fill="#FFFFFF"/><rect x="10" y="-32" width="12" height="52" fill="#E60012"/></g>`,
  },
  {
    slug: "voxis",
    fig: "FIG. 03 · MIDNIGHT",
    name: "Voxis",
    theme: "white",
    line1: "Zero-knowledge voting dApp on Midnight —",
    line2: "anonymous ballots with publicly verifiable results.",
    tags: ["ZK", "MIDNIGHT", "TYPESCRIPT"],
    motif: `<g transform="translate(478,120)" opacity="0.18"><polygon points="0,-28 24,0 0,28 -24,0" fill="none" stroke="#E60012" stroke-width="4"/><circle cx="0" cy="0" r="7" fill="#050507"/></g>`,
  },
  {
    slug: "devpulse",
    fig: "FIG. 04 · LIVE DEMO",
    name: "DevPulse",
    theme: "crimson",
    line1: "Real-time dev workspace: chat, node-based AI",
    line2: "Agent Studio, live sketchboard & browser terminal.",
    tags: ["REACT 19", "SOCKET.IO", "PRISMA"],
    motif: `<g transform="translate(476,120)" opacity="0.22"><rect x="-28" y="-20" width="56" height="40" rx="4" fill="none" stroke="#050507" stroke-width="3.5"/><path d="M-16,-4 l8,7 l-8,7 M-2,10 h16" fill="none" stroke="#050507" stroke-width="3" stroke-linecap="round"/></g>`,
  },
  {
    slug: "vertex",
    fig: "FIG. 05 · STELLAR",
    name: "Vertex",
    theme: "black",
    line1: "A DEX on Stellar — swap routing, order books",
    line2: "and liquidity pools powered by Soroban contracts.",
    tags: ["SOROBAN", "STELLAR", "DEFI"],
    motif: `<g transform="translate(478,120)" opacity="0.28"><path d="M-24,-10 h36 l-10,-10 M24,10 h-36 l10,10" fill="none" stroke="#FFFFFF" stroke-width="3.5" stroke-linecap="round"/></g>`,
  },
  {
    slug: "monad-arena",
    fig: "FIG. 06 · MONAD",
    name: "Monad Arena",
    theme: "white",
    line1: "2D multiplayer crystal-collecting browser game",
    line2: "built for the Monad hackathon — fast rounds onchain.",
    tags: ["GAME", "MONAD", "MULTIPLAYER"],
    motif: `<g transform="translate(478,120)" opacity="0.2"><polygon points="0,-28 18,-8 12,24 -12,24 -18,-8" fill="#E60012"/><polygon points="0,-28 18,-8 0,4 -18,-8" fill="#050507"/></g>`,
  },
];

/** Render a Persona 5 Calling Card project panel (560x185). */
export function renderProjectCard(project) {
  const W = 560;
  const H = 185;
  const t = CARD_THEMES[project.theme];
  const figW = Math.max(118, project.fig.length * 7.8 + 22);

  let tagX = 24;
  const tagSvg = project.tags
    .map((tag, i) => {
      const w = Math.max(60, tag.length * 7.6 + 22);
      const isAlt = i % 2 === 1;
      const bg = isAlt ? t.altPillBg : t.pillBg;
      const fg = isAlt ? t.altPillFg : t.pillFg;
      const stroke = project.theme === "black" && isAlt ? ` stroke="${C.black}" stroke-width="1"` : "";
      const out = `<rect x="${tagX}" y="138" width="${w}" height="24" fill="${bg}"${stroke}/><text x="${tagX + w / 2}" y="154" class="mono" font-size="9.5" font-weight="800" fill="${fg}" text-anchor="middle">${esc(tag)}</text>`;
      tagX += w + 8;
      return out;
    })
    .join("");

  const patId = `dots-${project.slug}`;
  const clipId = `clip-${project.slug}`;

  const body = [
    `<defs>`,
    `  <pattern id="${patId}" width="12" height="12" patternUnits="userSpaceOnUse"><circle cx="3" cy="3" r="1.2" fill="${t.dot}" opacity="0.16"/></pattern>`,
    `  <clipPath id="${clipId}"><rect width="${W}" height="${H}" rx="10"/></clipPath>`,
    `</defs>`,
    `<g clip-path="url(#${clipId})">`,
    `  <rect width="${W}" height="${H}" fill="${t.bg}"/>`,
    `  <rect width="${W}" height="${H}" fill="url(#${patId})"/>`,
    `  <polygon points="432,0 ${W},0 ${W},${H} 372,${H}" fill="${t.slash}" opacity="${t.slashOpacity}"/>`,
    `  <polygon points="492,0 ${W},0 ${W},68" fill="${t.corner}"/>`,
    `  ${project.motif}`,
    `  <g transform="translate(24,20)">`,
    `    <text x="0" y="18" class="sans" font-size="22" font-weight="900" fill="${t.title}">${esc(project.name)}</text>`,
    `    <g transform="translate(${Math.min(310, Math.max(122, project.name.length * 13 + 22))},0) rotate(-1.5)">`,
    `      <rect width="${figW.toFixed(0)}" height="22" fill="${t.pillBg}"/>`,
    `      <text x="${(figW / 2).toFixed(1)}" y="15" class="mono" font-size="9" font-weight="800" fill="${t.pillFg}" text-anchor="middle">${esc(project.fig)}</text>`,
    `    </g>`,
    `  </g>`,
    `  <text x="542" y="34" class="sans pulse" font-size="22" font-weight="900" fill="${t.arrow}" text-anchor="end">↗</text>`,
    `  <text x="24" y="78" class="sans" font-size="14.5" font-weight="600" fill="${t.body}">${esc(project.line1)}</text>`,
    `  <text x="24" y="100" class="sans" font-size="14.5" font-weight="600" fill="${t.body}">${esc(project.line2)}</text>`,
    `  ${tagSvg}`,
    `  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="10" fill="none" stroke="${t.border}" stroke-width="2.5"/>`,
    `</g>`,
  ].join("\n");

  return svgWrap(W, H, `${project.name} — Persona 5 Calling Card`, "", body);
}

/** Render Three Tracks skewed Persona 5 triptych (1200x215). */
export function renderTracks() {
  const W = 1200;
  const H = 215;
  const tracks = [
    {
      num: "TRACK 01",
      name: "AI / ML",
      l1: "Agents, LLM apps & voice AI",
      l2: "for people who need them most.",
      bg: C.ink,
      fg: C.white,
      sub: C.muted,
      accent: C.crimson,
      x: 16,
      icon: `<circle cx="326" cy="52" r="16" fill="none" stroke="#E60012" stroke-width="2.5"/><circle cx="326" cy="52" r="5" fill="#FFFFFF"/><line x1="302" y1="52" x2="350" y2="52" stroke="#E60012" stroke-width="2"/>`,
    },
    {
      num: "TRACK 02",
      name: "WEB3",
      l1: "DeFi, wallets, ZK & agent",
      l2: "payments across six chains.",
      bg: C.crimson,
      fg: C.black,
      sub: C.black,
      accent: C.white,
      x: 412,
      icon: `<polygon points="326,32 344,43 344,63 326,74 308,63 308,43" fill="none" stroke="#050507" stroke-width="3"/><circle cx="326" cy="53" r="5" fill="#FFFFFF"/>`,
    },
    {
      num: "TRACK 03",
      name: "FULL-STACK",
      l1: "Next.js to Postgres —",
      l2: "designed, built, deployed.",
      bg: C.white,
      fg: C.black,
      sub: C.darkMuted,
      accent: C.crimson,
      x: 808,
      icon: `<rect x="304" y="36" width="44" height="32" rx="3" fill="none" stroke="#050507" stroke-width="3"/><line x1="304" y1="47" x2="348" y2="47" stroke="#E60012" stroke-width="3"/>`,
    },
  ];

  const panels = tracks
    .map((tr) => {
      return [
        `<g transform="translate(${tr.x},14)">`,
        `  <polygon points="18,0 376,0 358,186 0,186" fill="${tr.bg}" stroke="${C.black}" stroke-width="3"/>`,
        `  <polygon points="18,0 144,0 138,28 12,28" fill="${tr.accent}"/>`,
        `  <text x="78" y="19" class="mono" font-size="10.5" font-weight="900" fill="${tr.accent === C.white ? C.black : C.white}" text-anchor="middle">${tr.num}</text>`,
        `  ${tr.icon}`,
        `  <text x="34" y="88" class="ransom" font-size="34" fill="${tr.fg}">${tr.name}</text>`,
        `  <text x="30" y="124" class="sans" font-size="15" font-weight="600" fill="${tr.sub}">${esc(tr.l1)}</text>`,
        `  <text x="30" y="146" class="sans" font-size="15" font-weight="600" fill="${tr.sub}">${esc(tr.l2)}</text>`,
        `</g>`,
      ].join("\n");
    })
    .join("\n");

  return svgWrap(W, H, "Three Tracks: AI/ML, Web3, Full-Stack", "", panels);
}

/** Render Persona 5 Confidants & Journey zigzag timeline (1200x470). */
export function renderJourney() {
  const W = 1200;
  const H = 470;
  const items = [
    ["2024 — NOW", "Founder & Founding Engineer @ Automa", "Agents · payments · Web3"],
    ["2024 — NOW", "Growth Team @ Nundina Finance", "Community · content · brand"],
    ["JUL 2026 — NOW", "Ambassador @ Stellar Development Foundation", "Developer & student engagement"],
    ["JUL 2026 — NOW", "Ambassador @ Midnight", "Privacy-chain education & campus events"],
    ["AUG 2026 — NOW", "Lead @ AWS Student Builder Group, GCELT", "Workshops on AWS, AI & emerging tech"],
    ["CAMPUS", "Founder @ Nakshatra Coding Club", "A coding community, from scratch"],
    ["CAMPUS", "Organizer @ College Hackathon", "Built & ran the event end to end"],
    ["2025 — 2029", "B.Tech @ GCELT, Kolkata", "Where it all runs in parallel"],
    ["2023 — 2024", "Developer & Creator @ Freelance", "Web3, product & DeFi exploration"],
  ];

  const rows = items
    .map(([date, role, detail], i) => {
      const col = i % 2;
      const row = Math.floor(i / 2);
      const x = col === 0 ? 40 : 626;
      const y = 26 + row * 86;
      const isNow = date.includes("NOW");
      const badgeBg = isNow ? C.crimson : C.white;
      const badgeFg = isNow ? C.white : C.black;

      return [
        `<g transform="translate(${x},${y})">`,
        `  <polygon points="8,0 534,0 526,72 0,72" fill="#12131A" stroke="${isNow ? C.crimson : C.grid}" stroke-width="1.8"/>`,
        `  <polygon points="8,0 138,0 132,22 2,22" fill="${badgeBg}"/>`,
        `  <text x="69" y="15" class="mono" font-size="9.5" font-weight="900" fill="${badgeFg}" text-anchor="middle">${esc(date)}</text>`,
        `  <text x="20" y="44" class="sans" font-size="14.5" font-weight="800" fill="${C.white}">${esc(role)}</text>`,
        `  <text x="20" y="63" class="sans" font-size="12.5" fill="${C.muted}">${esc(detail)}</text>`,
        `</g>`,
      ].join("\n");
    })
    .join("\n");

  const body = [
    `<rect width="${W}" height="${H}" rx="12" fill="${C.ink}" stroke="${C.grid}" stroke-width="1.5"/>`,
    `<line x1="600" y1="20" x2="600" y2="446" stroke="${C.crimson}" stroke-width="3" stroke-dasharray="8 6"/>`,
    rows,
  ].join("\n");

  return svgWrap(W, H, "Confidants & Journey Timeline", "", body);
}

/** Render compact crimson Calling Card for right column above Streak (560x145). */
export function renderNowCard() {
  const W = 560;
  const H = 145;
  const body = [
    `<rect width="${W}" height="${H}" rx="10" fill="${C.crimson}" stroke="${C.black}" stroke-width="3"/>`,
    `<polygon points="410,0 ${W},0 ${W},${H} 355,${H}" fill="${C.black}" opacity="0.14"/>`,
    `<g transform="translate(22,18) rotate(-1.5)">`,
    `  <rect width="152" height="22" fill="${C.black}"/>`,
    `  <text x="76" y="15" class="mono" font-size="10" font-weight="900" fill="${C.white}" text-anchor="middle">CALLING CARD · NOW</text>`,
    `</g>`,
    `<text x="22" y="68" class="sans" font-size="17" font-weight="800" fill="${C.black}">Open to select projects, hackathons &amp; collabs</text>`,
    `<text x="22" y="90" class="sans" font-size="13.5" font-weight="600" fill="${C.black}">Focusing on autonomous AI agents, DeFi &amp; community growth.</text>`,
    `<g transform="translate(22,106)">`,
    `  <rect width="92" height="22" fill="${C.black}"/><text x="46" y="15" class="mono" font-size="9.5" font-weight="800" fill="${C.white}" text-anchor="middle">AI AGENTS</text>`,
    `  <rect x="100" width="64" height="22" fill="${C.white}"/><text x="132" y="15" class="mono" font-size="9.5" font-weight="800" fill="${C.black}" text-anchor="middle">DEFI</text>`,
    `  <rect x="172" width="128" height="22" fill="${C.black}"/><text x="236" y="15" class="mono" font-size="9.5" font-weight="800" fill="${C.white}" text-anchor="middle">KOLKATA · IST</text>`,
    `</g>`,
  ].join("\n");
  return svgWrap(W, H, "Calling Card — Open to Build", "", body);
}

/** Render Off the Clock Persona 5 triptych (1200x230). */
export function renderOffclock() {
  const W = 1200;
  const H = 230;
  const eqBars = Array.from({ length: 14 }, (_, i) => {
    const h = 14 + ((i * 19) % 34);
    const dur = (0.7 + (i % 4) * 0.2).toFixed(2);
    return `<rect x="${316 + i * 10}" y="${174 - h}" width="6" height="${h}" fill="${i % 2 === 0 ? C.white : C.black}" style="animation:eq ${dur}s ease-in-out ${(i * 0.08).toFixed(2)}s infinite alternate;transform-origin:0 174px"/>`;
  }).join("");

  const extraCss = `@keyframes eq{from{transform:scaleY(.3)}to{transform:scaleY(1)}}`;
  const body = [
    // Panel 1: The Midnight Echoes (Crimson)
    `<g transform="translate(16,14)">`,
    `  <polygon points="12,0 474,0 456,200 0,200" fill="${C.crimson}" stroke="${C.black}" stroke-width="3"/>`,
    `  <rect x="24" y="20" width="194" height="22" fill="${C.black}"/>`,
    `  <text x="121" y="35" class="mono" font-size="9.5" font-weight="900" fill="${C.white}" text-anchor="middle">♪ CO-FOUNDER · INDIE-POP</text>`,
    `  <text x="24" y="84" class="ransom" font-size="30" fill="${C.white}">The Midnight Echoes</text>`,
    `  <text x="24" y="118" class="sans" font-size="14.5" font-weight="600" fill="${C.black}">Bengali folk meets modern youth culture —</text>`,
    `  <text x="24" y="140" class="sans" font-size="14.5" font-weight="600" fill="${C.black}">original music, live on stage.</text>`,
    `  ${eqBars}`,
    `</g>`,
    // Panel 2: Space & Math (Pitch Black)
    `<g transform="translate(490,14)">`,
    `  <polygon points="18,0 352,0 334,200 0,200" fill="${C.ink}" stroke="${C.grid}" stroke-width="2"/>`,
    `  <rect x="26" y="20" width="154" height="22" fill="${C.crimson}"/>`,
    `  <text x="103" y="35" class="mono" font-size="9.5" font-weight="900" fill="${C.white}" text-anchor="middle">SPACE &amp; MATH</text>`,
    `  <text x="26" y="84" class="ransom" font-size="30" fill="${C.white}">e^(iπ) + 1 = 0</text>`,
    `  <text x="26" y="118" class="sans" font-size="14" fill="${C.muted}">Orbits, rockets &amp; mathematics —</text>`,
    `  <text x="26" y="140" class="sans" font-size="14" fill="${C.muted}">still the most beautiful line.</text>`,
    `  <ellipse cx="268" cy="158" rx="42" ry="14" transform="rotate(-18 268 158)" fill="none" stroke="${C.crimson}" stroke-width="2.2"/>`,
    `  <circle cx="268" cy="158" r="6" fill="${C.white}"/>`,
    `</g>`,
    // Panel 3: Bengali Heritage (Stark White)
    `<g transform="translate(842,14)">`,
    `  <polygon points="18,0 342,0 330,200 0,200" fill="${C.white}" stroke="${C.black}" stroke-width="3"/>`,
    `  <rect x="26" y="20" width="126" height="22" fill="${C.black}"/>`,
    `  <text x="89" y="35" class="mono" font-size="9.5" font-weight="900" fill="${C.white}" text-anchor="middle">HERITAGE ART</text>`,
    `  <text x="26" y="84" class="ransom" font-size="28" fill="${C.black}">Pattachitra</text>`,
    `  <text x="26" y="118" class="sans" font-size="14.5" font-weight="600" fill="${C.darkMuted}">Alpona &amp; Kalighat geometry</text>`,
    `  <text x="26" y="140" class="sans" font-size="14.5" font-weight="600" fill="${C.darkMuted}">woven into digital craft.</text>`,
    `  <polygon points="274,132 296,158 274,184 252,158" fill="none" stroke="${C.crimson}" stroke-width="3"/>`,
    `  <circle cx="274" cy="158" r="5" fill="${C.black}"/>`,
    `</g>`,
  ].join("\n");

  return svgWrap(W, H, "Off the clock — The Midnight Echoes, space, math, heritage", extraCss, body);
}

/** Render Persona 5 Calling Card closing banner (1200x210). */
export function renderFooter() {
  const W = 1200;
  const H = 210;
  const headline = ransomTiles("TAKE YOUR HEART", 74, 52, 34, 24);
  const body = [
    `<clipPath id="fc"><rect width="${W}" height="${H}" rx="10"/></clipPath>`,
    `<g clip-path="url(#fc)">`,
    `  <rect width="${W}" height="${H}" fill="${C.ink}"/>`,
    `  <polygon points="730,0 ${W},0 ${W},${H} 620,${H}" fill="${C.crimson}"/>`,
    `  <polygon points="712,0 734,0 624,${H} 602,${H}" fill="${C.white}"/>`,
    `  <g transform="translate(74,20) rotate(-1.5)">`,
    `    <rect width="194" height="22" fill="${C.crimson}"/>`,
    `    <text x="97" y="15" class="mono" font-size="10" font-weight="900" fill="${C.white}" text-anchor="middle">LET'S BUILD TOGETHER</text>`,
    `  </g>`,
    `  ${headline.svg}`,
    `  <text x="74" y="132" class="sans" font-size="15" font-weight="600" fill="${C.muted}">Less noise. More impact. Open to AI agents, DeFi &amp; community builds.</text>`,
    `  <text x="74" y="164" class="mono" font-size="11" fill="${C.white}">KOLKATA · GMT+5:30 · @ARG0506</text>`,
    `  <text x="1140" y="98" class="bn" font-size="32" font-weight="800" fill="${C.white}" text-anchor="end">আবার দেখা হবে</text>`,
    `  <text x="1140" y="128" class="mono" font-size="11" font-weight="800" fill="${C.black}" text-anchor="end">SEE YOU AGAIN · PHANTOM BUILDER</text>`,
    `  <rect x="1" y="1" width="${W - 2}" height="${H - 2}" rx="10" fill="none" stroke="${C.crimson}" stroke-width="2.5"/>`,
    `</g>`,
  ].join("\n");

  return svgWrap(W, H, "Take Your Heart — Let's build something together", "", body);
}

function main() {
  const outputs = [
    ["assets/ribbons/contributions.svg", renderRibbon({ tag: "SIGNAL", title: "MY CONTRIBUTIONS", width: 460 })],
    ["assets/ribbons/tech-stack.svg", renderRibbon({ tag: "ARSENAL", title: "MY TECH STACK", width: 360 })],
    ["assets/ribbons/targets.svg", renderRibbon({ tag: "TARGETS", title: "FEATURED WORK", width: 440 })],
    ["assets/ribbons/confidants.svg", renderRibbon({ tag: "CONFIDANTS", title: "THE JOURNEY", width: 410 })],
    ["assets/ribbons/offclock.svg", renderRibbon({ tag: "BEYOND CODE", title: "OFF THE CLOCK", width: 420 })],
    ["assets/ribbons/tracks.svg", renderRibbon({ tag: "FOCUS", title: "THREE TRACKS", width: 400 })],
    ["assets/tracks.svg", renderTracks()],
    ["assets/journey.svg", renderJourney()],
    ["assets/now-card.svg", renderNowCard()],
    ["assets/offclock.svg", renderOffclock()],
    ["assets/footer.svg", renderFooter()],
    ...PROJECTS.map((p) => [`assets/projects/${p.slug}.svg`, renderProjectCard(p)]),
  ];

  const root = process.env.ASSETS_ROOT || ".";
  for (const [rel, svg] of outputs) {
    const dest = join(root, rel);
    mkdirSync(dirname(dest), { recursive: true });
    writeFileSync(dest, svg);
    console.log(`wrote ${dest}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  main();
}
