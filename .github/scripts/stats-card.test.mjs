import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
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

  it("uses pathLength=1 on the animated spline path so volatile curves are not truncated", () => {
    const user = buildMockUser();
    const contrib = renderContributions(user, "arg0506");
    assert.match(contrib, /<path[^>]*pathLength="1"[^>]*class="draw"/);
    assert.ok(contrib.includes("stroke-dasharray:1;stroke-dashoffset:1"));
  });

  it("handles null entries in repositories.nodes and contributionDays without throwing or NaN", () => {
    const userWithNulls = {
      followers: { totalCount: 5 },
      repositories: {
        totalCount: 2,
        nodes: [null, { stargazerCount: 4, forkCount: 2 }, {}],
      },
      contributionsCollection: {
        contributionCalendar: {
          weeks: [
            null,
            {
              contributionDays: [
                null,
                { date: "2026-11-29", contributionCount: 3 },
                { date: "2026-11-30" },
              ],
            },
          ],
        },
      },
    };
    const bar = renderStatBar(userWithNulls, "arg0506");
    const contrib = renderContributions(userWithNulls, "arg0506");
    const streak = renderStreak(userWithNulls, "arg0506", "2026-11-30");
    assert.ok(bar.includes(">4<") && bar.includes(">2<"));
    assert.ok(!contrib.includes("NaN"));
    assert.ok(!streak.includes("NaN"));
  });

  it("separates SVG transform from CSS .star animation in assets/hero.svg", () => {
    const hero = readFileSync(new URL("../../assets/hero.svg", import.meta.url), "utf8");
    assert.ok(!/<g[^>]*transform="translate\(88,64\)"[^>]*class="star"/.test(hero));
    assert.match(hero, /<g transform="translate\(88,64\)">\s*<g class="star">/);
  });
});
