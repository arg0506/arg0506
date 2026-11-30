import { describe, it } from "node:test";
import assert from "node:assert/strict";
import {
  PROJECTS,
  renderRibbon,
  renderProjectCard,
  renderTracks,
  renderJourney,
  renderOffclock,
  renderNowCard,
  renderFooter,
} from "./build-static-assets.mjs";

function assertValidSvg(svg, label) {
  assert.match(svg, /^<svg[^>]+xmlns="http:\/\/www\.w3\.org\/2000\/svg"/, `${label}: missing xmlns`);
  assert.match(svg, /<\/svg>$/, `${label}: missing closing tag`);
  assert.ok(!svg.includes("<script"), `${label}: disallowed <script>`);
  assert.ok(!/@import|@font-face/.test(svg), `${label}: disallowed external font`);
  assert.ok(svg.includes("prefers-reduced-motion"), `${label}: missing prefers-reduced-motion`);
  assert.ok(!svg.includes("NaN"), `${label}: contains NaN`);
}

describe("build-static-assets", () => {
  it("renders all 6 comic ribbons without clipping top tag stroke", () => {
    const ribbons = [
      ["SIGNAL", "MY CONTRIBUTIONS", 460],
      ["ARSENAL", "MY TECH STACK", 360],
      ["TARGETS", "FEATURED WORK", 440],
      ["CONFIDANTS", "THE JOURNEY", 410],
      ["BEYOND CODE", "OFF THE CLOCK", 420],
      ["TRACKS", "THREE TRACKS", 400],
    ];
    for (const [tag, title, w] of ribbons) {
      const svg = renderRibbon({ tag, title, width: w });
      assertValidSvg(svg, title);
      assert.ok(svg.includes(tag), `${title}: missing tag ${tag}`);
      assert.ok(svg.includes('viewBox="0 0 ' + w + ' 68"'), `${title}: expected 68px height for unclipped tag`);
      assert.ok(svg.includes("translate(") && !svg.includes(",2) rotate"), `${title}: top tag must have >=6px Y clearance`);
    }
  });

  it("renders all 6 distinct Persona 5 project calling cards with alternating themes", () => {
    assert.equal(PROJECTS.length, 6);
    const themes = new Set();
    for (const project of PROJECTS) {
      const svg = renderProjectCard(project);
      assertValidSvg(svg, project.slug);
      assert.ok(svg.includes(project.name), `missing name ${project.name}`);
      themes.add(project.theme);
    }
    assert.deepEqual([...themes].sort(), ["black", "crimson", "white"]);
  });

  it("renders tracks, journey, now-card, offclock, and footer SVGs with verified content", () => {
    const tracks = renderTracks();
    assertValidSvg(tracks, "tracks");
    assert.ok(tracks.includes("AI / ML") && tracks.includes("WEB3") && tracks.includes("FULL-STACK"));

    const journey = renderJourney();
    assertValidSvg(journey, "journey");
    assert.ok(journey.includes("2026 — NOW") && journey.includes("Growth Lead @ Nundina Finance") && journey.includes("SLAB"));
    assert.ok(!journey.includes("2024 — NOW") && !journey.includes("Growth Team"));

    const nundinaCard = renderProjectCard(PROJECTS.find((p) => p.slug === "nundina"));
    assert.ok(nundinaCard.includes("GROWTH LEAD"));

    const now = renderNowCard();
    assertValidSvg(now, "now-card");
    assert.ok(now.includes("CALLING CARD") && now.includes("AI AGENTS"));

    const off = renderOffclock();
    assertValidSvg(off, "offclock");
    assert.ok(off.includes("SPACE") && off.includes("e^(iπ) + 1 = 0"));
    assert.ok(!/Midnight Echoes|Bengali|Pattachitra|Alpona|Kalighat/i.test(off));

    const footer = renderFooter();
    assertValidSvg(footer, "footer");
    assert.ok(footer.includes("Take Your Heart") && footer.includes("PHANTOM BUILDER"));
    assert.ok(!/আবার|Noto Sans Bengali|\.bn/.test(footer));
  });
});
