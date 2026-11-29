import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const read = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

test("Play presents Games, Players, Requests, and Mine as sibling local views", async () => {
  const [page, router] = await Promise.all([
    read("packages/frontend/src/events/PlayPage.tsx"),
    read("apps/web/src/app/router/HoomaRouter.tsx"),
  ]);

  assert.match(page, /type PlayView = "games" \| "players" \| "requests" \| "mine";/);
  assert.match(page, /useState<PlayView>\("games"\)/);
  assert.match(
    page,
    /className="play-view-tabs"[\s\S]*role="tablist"[\s\S]*aria-label="Play sections"/,
  );
  assert.match(page, />\s*Games\s*<\/button>/);
  assert.match(page, />\s*Players\s*<\/button>/);
  assert.match(page, />\s*Requests\s*<\/button>/);
  assert.match(page, />\s*Mine\s*<\/button>/);
  assert.match(page, /aria-selected=\{activeView === "games"\}/);
  assert.match(page, /aria-selected=\{activeView === "players"\}/);
  assert.match(page, /aria-selected=\{activeView === "requests"\}/);
  assert.match(page, /aria-selected=\{activeView === "mine"\}/);
  assert.match(
    page,
    /\{activeView === "games" \? \(\s*<div className="hooma-lane--content">\s*<section className="play-section" aria-labelledby="open-matches-title">/s,
  );
  assert.match(
    page,
    /\{activeView === "players" \? \(\s*<div className="hooma-lane--content">\s*<section className="play-section" aria-labelledby="players-looking-title">/s,
  );
  assert.match(
    page,
    /\{activeView === "requests" \? \(\s*<div className="hooma-lane--content">\s*<PlayRequestsPane \/>\s*<\/div>\s*\) : null\}/,
  );
  assert.match(
    page,
    /\{activeView === "mine" \? \(\s*<div className="hooma-lane--content">\s*<section className="play-section play-mine" aria-labelledby="mine-title">/s,
  );
  assert.doesNotMatch(page, /hidden=\{activeView/);
  assert.match(router, /path="\/play" element=\{<PlayPage \/>\}/);
  assert.doesNotMatch(router, /path="\/play\/(?:games|players|requests|mine|open-matches)"/);
});

test("Play uses the shared equal-width single-row tabs at every viewport", async () => {
  const [controls, playCss, playerListingCss] = await Promise.all([
    read("apps/web/src/controls.css"),
    read("packages/frontend/src/events/play.css"),
    read("packages/frontend/src/events/play-player-listing.css"),
  ]);

  assert.match(
    controls,
    /\[role="tablist"\][\s\S]*?grid-auto-flow:\s*column;[\s\S]*?grid-auto-columns:\s*minmax\(0, 1fr\);/,
  );
  assert.doesNotMatch(playCss + playerListingCss, /\.play-view-tabs/);
});

test("Play detail and Open Matches use the authenticated Play API authority", async () => {
  const [detailPage, eventApi, playApi, rideDestinationFields] = await Promise.all([
    read("packages/frontend/src/events/EventDetailPage.tsx"),
    read("packages/frontend/src/events/api.ts"),
    read("packages/frontend/src/events/play-api.ts"),
    read("packages/frontend/src/rides/RideDestinationFields.tsx"),
  ]);

  assert.match(
    detailPage,
    /setEvent\(await eventApi\.publicDetail\(eventId\)\);[\s\S]*setEvent\(await playApi\.matchDetail\(eventId\)\);/,
  );
  assert.match(detailPage, /reason instanceof HoomaApiError && reason\.status === 401/);
  assert.doesNotMatch(eventApi, /publicPlay/);
  assert.match(playApi, /openMatches: \(query: OpenPlayMatchQuery = \{\}\)/);
  assert.match(playApi, /\/api\/v1\/play\/open-matches/);
  assert.match(playApi, /cursor/);
  assert.match(playApi, /matchDetail: \(eventId: string\)/);
  assert.match(playApi, /\/api\/v1\/play\/matches\/\$\{encodeURIComponent\(eventId\)\}/);
  assert.match(
    rideDestinationFields,
    /Promise\.all\(\[playApi\.openMatches\(\), eventApi\.publicWatch\(\)\]\)/,
  );
  assert.doesNotMatch(rideDestinationFields, /eventApi\.publicPlay/);
});

test("PLAY_TOP is only managed artwork while Create match and section tabs remain independent", async () => {
  const page = await read("packages/frontend/src/events/PlayPage.tsx");
  assert.ok(page.includes('placementId="PLAY_TOP"'));
  assert.ok(page.includes('className="page-banner--play"'));
  assert.equal(page.includes("fallback={"), false);
  assert.equal(page.includes("<h1>PLAY</h1>"), false);
  const banner = page.indexOf("<PageBanner");
  const action = page.indexOf("Create match");
  const tabs = page.indexOf('className="play-view-tabs"');
  assert.ok(banner >= 0 && action > banner && tabs > action);
  assert.match(page, /href="\/events\/new"/);
  assert.equal(page.includes("<PlayHero"), false);
});
