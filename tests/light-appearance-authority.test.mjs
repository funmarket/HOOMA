import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const mainSource = new URL("../apps/web/src/main.tsx", import.meta.url);
const themeCss = new URL("../apps/web/src/theme.css", import.meta.url);
const legacyCss = new URL("../apps/web/src/styles.css", import.meta.url);
const accountCss = new URL("../apps/web/src/account/account.css", import.meta.url);
const profileCss = new URL("../apps/web/src/profile/profile.css", import.meta.url);
const lightCss = new URL("../apps/web/src/light-mode.css", import.meta.url);

function contrastRatio(foreground, background) {
  const luminance = (hex) => {
    const channels = hex
      .slice(1)
      .match(/.{2}/g)
      .map((channel) => Number.parseInt(channel, 16) / 255)
      .map((channel) =>
        channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4,
      );
    return 0.2126 * channels[0] + 0.7152 * channels[1] + 0.0722 * channels[2];
  };

  const light = Math.max(luminance(foreground), luminance(background));
  const dark = Math.min(luminance(foreground), luminance(background));
  return (light + 0.05) / (dark + 0.05);
}

async function cssFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const target = new URL(
      entry.name,
      directory.href.endsWith("/") ? directory : `${directory.href}/`,
    );
    if (entry.isDirectory()) files.push(...(await cssFiles(target)));
    else if (entry.name.endsWith(".css") && entry.name !== "light-mode.css") files.push(target);
  }
  return files;
}

test("Light appearance exposes the complete high-contrast HOOMA palette", async () => {
  const css = await readFile(themeCss, "utf8");
  const light = css.match(/:root\[data-theme="light"\]\s*\{([\s\S]*?)\}/)?.[1] ?? "";

  assert.match(light, /--hooma-ui-bg:\s*#f8fafc/);
  assert.match(light, /--hooma-ui-surface:\s*#ffffff/);
  assert.match(light, /--hooma-ui-subtle:\s*#f1f5f9/);
  assert.match(light, /--hooma-ui-outline:\s*#cbd5e1/);
  assert.match(light, /--hooma-ui-text:\s*#0f172a/);
  assert.match(light, /--hooma-ui-text-description:\s*#475569/);
  assert.match(light, /--hooma-ui-accent:\s*#65a30d/);
  assert.match(light, /--hooma-ui-accent-text:\s*#4d7c0f/);
  assert.match(light, /--app-gold:\s*#8a6500/);
  assert.match(light, /--app-people-blue:\s*#1d4ed8/);
});

test("Light palette text and primary actions preserve readable contrast", () => {
  assert.ok(contrastRatio("#0f172a", "#ffffff") >= 4.5);
  assert.ok(contrastRatio("#475569", "#ffffff") >= 4.5);
  assert.ok(contrastRatio("#4d7c0f", "#ffffff") >= 4.5);
  assert.ok(contrastRatio("#5f6e83", "#f1f5f9") >= 4.5);
  assert.ok(contrastRatio("#65a30d", "#ffffff") >= 3);
  assert.ok(contrastRatio("#1d4ed8", "#f8fafc") >= 4.5);
  assert.ok(contrastRatio("#8a6500", "#ffffff") >= 4.5);
  assert.ok(contrastRatio("#b91c1c", "#ffffff") >= 4.5);
});

test("Light converted Athletes surfaces own readable descendant colors", async () => {
  const light = await readFile(lightCss, "utf8");

  assert.match(light, /\.athletes-hero h1[\s\S]*color:\s*var\(--hooma-ui-text\)/);
  assert.match(light, /\.athletes-hero p[\s\S]*color:\s*var\(--hooma-ui-text-meta\)/);
  assert.match(light, /\.athletes-back[\s\S]*color:\s*var\(--hooma-ui-accent-text\)/);
  assert.match(
    light,
    /\.athletes-calendar__weekdays span[\s\S]*color:\s*var\(--hooma-ui-text-meta\)/,
  );
  assert.match(light, /\.athletes-calendar__day[\s\S]*color:\s*var\(--hooma-ui-text-description\)/);
  assert.match(
    light,
    /\.athletes-photo-board__heading p[\s\S]*color:\s*var\(--hooma-ui-text-meta\)/,
  );
  assert.match(
    light,
    /\.athletes-direct-add__field > span[\s\S]*color:\s*var\(--hooma-ui-text-meta\)/,
  );
});

test("Light Calendar event counts use dark amber on white day cells", async () => {
  const light = await readFile(lightCss, "utf8");

  assert.match(light, /\.athletes-calendar__grid button small\s*\{[^}]*color:\s*#705000/);
  assert.ok(contrastRatio("#705000", "#ffffff") >= 4.5);
  assert.ok(contrastRatio("#705000", "#eaf5ed") >= 4.5);
});

test("Light retained dark athlete and lineup cards keep light foregrounds", async () => {
  const light = await readFile(lightCss, "utf8");

  assert.match(light, /\.active-athlete-row[\s\S]*background:\s*#1f1f1f;[\s\S]*color:\s*#f7f7f7/);
  assert.match(light, /\.active-athlete-row :is\(strong, span, small\)[\s\S]*color:\s*#f7f7f7/);
  assert.match(
    light,
    /\.team-lineup-field\s+:is\([\s\S]*\.team-lineup-nameplate[\s\S]*\)[\s\S]*color:\s*#f7f7f7/,
  );
});

test("Light Whistle uses its real root and readable room controls", async () => {
  const light = await readFile(lightCss, "utf8");

  assert.match(
    light,
    /\.hooma-whistle-board[\s\S]*background:\s*var\(--hooma-ui-surface\);[\s\S]*color:\s*var\(--hooma-ui-text-description\)/,
  );
  assert.match(light, /\.whistle-action__label[\s\S]*color:\s*var\(--hooma-ui-accent-text\)/);
  assert.match(
    light,
    /\.whistle-message__body[\s\S]*color:\s*var\(--hooma-ui-text-description\) !important/,
  );
  assert.match(light, /\.whistle-room-state[\s\S]*color:\s*var\(--hooma-ui-text-meta\)/);
  assert.match(light, /\.whistle-quota strong\s*\{[^}]*color:\s*var\(--hooma-ui-accent-text\)/);
  assert.match(
    light,
    /\.whistle-message__avatar\s*\{[^}]*background:\s*var\(--hooma-ui-surface-raised\);[^}]*color:\s*var\(--hooma-ui-accent-text\)/,
  );
  assert.ok(contrastRatio("#245c33", "#eaf5ed") >= 4.5);
});

test("Light retained dark Community fallbacks keep light foregrounds", async () => {
  const light = await readFile(lightCss, "utf8");

  assert.match(light, /\.hooma-member-avatar\s*\{[^}]*color:\s*#f7f7f7/);
  assert.match(
    light,
    /\.hooma-card-logo \.hooma-community-logo-fallback,[\s\S]*\.hooma-hq-logo \.hooma-community-logo-fallback\s*\{[^}]*color:\s*#f7f7f7/,
  );
  assert.match(light, /\.hooma-visibility-indicator\s*\{[^}]*color:\s*#f7f7f7/);
  assert.ok(contrastRatio("#f7f7f7", "#0a0b0b") >= 4.5);
  assert.ok(contrastRatio("#f7f7f7", "#070808") >= 4.5);
});

test("Light HOOMA Now Ride detail owns every white-surface descendant", async () => {
  const light = await readFile(lightCss, "utf8");

  assert.match(light, /\.hooma-now-card\s*\{[^}]*--now-accent:\s*#705000/);
  assert.match(light, /\.hooma-now-card\[data-tone="green"\]\s*\{[^}]*--now-accent:\s*#15803d/);
  assert.match(light, /\.hooma-now-card\[data-tone="orange"\]\s*\{[^}]*--now-accent:\s*#a33c00/);
  assert.match(
    light,
    /\.hooma-now-ride-detail__avatar\s*\{[^}]*background:\s*var\(--hooma-ui-bg\)/,
  );
  assert.match(
    light,
    /\.hooma-now-ride-detail__requester small\s*\{[^}]*color:\s*var\(--hooma-ui-text-meta\)/,
  );
  assert.match(
    light,
    /\.hooma-now-ride-detail__facts > div\s*\{[^}]*border-color:\s*var\(--hooma-ui-outline\);[^}]*background:\s*var\(--hooma-ui-bg\)/,
  );
  assert.match(
    light,
    /\.hooma-now-ride-detail__facts dt\s*\{[^}]*color:\s*var\(--hooma-ui-text-meta\)/,
  );
  assert.match(
    light,
    /\.hooma-now-ride-detail__note\s*,[\s\S]*\.hooma-now-ride-detail__state\s*\{[^}]*color:\s*var\(--hooma-ui-text-meta\)/,
  );
  assert.match(light, /\.hooma-now-ride-detail__state\.is-error\s*\{[^}]*color:\s*#b91c1c/);
  assert.match(light, /\.hooma-now-ride-detail__state\.is-success\s*\{[^}]*color:\s*#15803d/);
  assert.match(
    light,
    /\.hooma-now-ride-detail__whistle label > span\s*\{[^}]*color:\s*var\(--hooma-ui-text-description\)/,
  );
  assert.match(
    light,
    /\.hooma-now-ride-detail__whistle > small\s*\{[^}]*color:\s*var\(--hooma-ui-text-meta\)/,
  );
  assert.match(
    light,
    /\.hooma-now-ride-detail__whistle > small\.is-over\s*\{[^}]*color:\s*#b91c1c/,
  );
  assert.ok(contrastRatio("#b91c1c", "#ffffff") >= 4.5);
  assert.ok(contrastRatio("#15803d", "#ffffff") >= 4.5);
  assert.ok(contrastRatio("#705000", "#ffffff") >= 4.5);
  assert.ok(contrastRatio("#a33c00", "#ffffff") >= 4.5);
});

test("Light Gamers forms, success state and back link use readable pairings", async () => {
  const light = await readFile(lightCss, "utf8");

  assert.match(
    light,
    /\.gamers-page \.field span\s*\{[^}]*color:\s*var\(--hooma-ui-text-description\)/,
  );
  assert.match(
    light,
    /\.gamers-page \.success-box\s*\{[^}]*background:\s*#dcfce7;[^}]*color:\s*#15803d/,
  );
  assert.match(light, /\.gamer-back-link\s*\{[^}]*color:\s*var\(--hooma-ui-accent-text\)/);
  assert.ok(contrastRatio("#15803d", "#dcfce7") >= 4.5);
  assert.ok(contrastRatio("#245c33", "#ffffff") >= 4.5);
});

test("Light converted cards override Dark-only body copy", async () => {
  const light = await readFile(lightCss, "utf8");

  for (const selector of [
    ".request-card__body > span",
    ".request-detail p",
    ".hooma-now-card__title",
    ".hooma-member-identity strong",
    ".pickup-match-card-top strong",
    ".team-offer-request__message",
    ".gamer-handle",
  ]) {
    assert.ok(light.includes(selector), `missing Light descendant owner: ${selector}`);
  }

  assert.match(
    light,
    /\.request-card__body > span[\s\S]*color:\s*var\(--hooma-ui-text-description\)/,
  );
  assert.match(light, /\.request-detail p[\s\S]*color:\s*var\(--hooma-ui-text-description\)/);
  assert.match(light, /\.hooma-now-card__title[\s\S]*color:\s*var\(--hooma-ui-text\)/);
  assert.match(light, /\.hooma-member-identity strong[\s\S]*color:\s*var\(--hooma-ui-text\)/);
  assert.match(light, /\.pickup-match-card-top strong[\s\S]*color:\s*var\(--hooma-ui-text\)/);
  assert.match(
    light,
    /\.team-offer-request__message[\s\S]*color:\s*var\(--hooma-ui-text-description\)/,
  );
  assert.match(light, /\.gamer-handle[\s\S]*color:\s*var\(--hooma-ui-text\)/);
});

test("shared action labels use an outlined surface and a pressable lip", async () => {
  const controls = await readFile(new URL("../apps/web/src/controls.css", import.meta.url), "utf8");
  assert.match(controls, /background:\s*var\(--control-rest\)/);
  assert.match(controls, /--control-rest:\s*var\(--hooma-ui-surface\)/);
  assert.match(controls, /--control-ink:\s*var\(--hooma-ui-accent-text\)/);
  assert.match(controls, /box-shadow:\s*0 3px 0 var\(--control-lip\)/);
  assert.match(controls, /translate:\s*0 2px/);
});

test("Light converted secondary panels do not retain pale Dark-only foregrounds", async () => {
  const light = await readFile(lightCss, "utf8");

  assert.match(light, /\.play-matchday-actions strong\s*\{[^}]*color:\s*var\(--hooma-ui-text\)/);
  assert.match(light, /\.play-matchday-actions span\s*\{[^}]*color:\s*var\(--hooma-ui-text-meta\)/);
  assert.match(
    light,
    /\.play-matchday-actions a::after\s*\{[^}]*color:\s*var\(--hooma-ui-accent-text\)/,
  );
  assert.match(light, /\.request-create-context strong\s*\{[^}]*color:\s*var\(--hooma-ui-text\)/);
  assert.match(
    light,
    /\.request-create-context span\s*\{[^}]*color:\s*var\(--hooma-ui-text-meta\)/,
  );
  assert.match(
    light,
    /\.gamers-home-tabs button\.active\s*\{[^}]*color:\s*var\(--hooma-ui-accent-text\)/,
  );
  assert.match(light, /\.gamer-whistle-error\s*\{[^}]*color:\s*#b91c1c/);
  assert.match(light, /\.place-owner-tools button\s*\{[^}]*color:\s*#b91c1c/);
});

test("Light Pitch toolbar uses strong foreground colors", async () => {
  const light = await readFile(lightCss, "utf8");

  assert.match(light, /\.pitch-back-link[\s\S]*color:\s*var\(--hooma-ui-accent-text\)/);
  assert.match(light, /\.pitch-owner-link[\s\S]*color:\s*var\(--hooma-ui-accent-text\)/);
});

test("Dark appearance is owned by the charcoal root palette", async () => {
  const css = await readFile(themeCss, "utf8");
  const root = css.match(/:root\s*\{([\s\S]*?)\}/)?.[1] ?? "";

  assert.match(root, /--hooma-ui-bg:\s*#131314/);
  assert.match(root, /--hooma-ui-surface-raised:\s*#282a2c/);
  assert.match(root, /--hooma-ui-surface:\s*#1e1f20/);
  assert.match(root, /--hooma-ui-text:\s*#e3e3e3/);
  assert.match(root, /--app-gold:\s*#e8c36a/);
  assert.match(root, /--hooma-ui-accent:\s*#a3e635/);
  assert.doesNotMatch(css, /:root\[data-appearance="dark"\]\s*\{/);
});

test("the complete Light Mode layer loads after every feature stylesheet", async () => {
  const source = await readFile(mainSource, "utf8");
  const lightIndex = source.indexOf('import "./light-mode.css"');

  assert.ok(lightIndex > source.indexOf('import "./theme.css"'));
  assert.ok(lightIndex > source.indexOf('import "./account/account.css"'));
  assert.ok(lightIndex > source.indexOf('import "./profile/profile.css"'));
  assert.ok(lightIndex > source.indexOf('import "./telegram/runtime.css"'));
});

test("legacy global CSS does not own the application color scheme", async () => {
  const css = await readFile(legacyCss, "utf8");
  const root = css.match(/:root\s*\{([\s\S]*?)\}/)?.[1] ?? "";

  assert.doesNotMatch(root, /\bcolor\s*:/);
  assert.doesNotMatch(root, /\bbackground\s*:/);
  assert.doesNotMatch(css, /--shell-inline|foundation-shell--inline-/);
  assert.match(css, /\.panel\s*\{[\s\S]*border:\s*1px solid var\(--app-line-strong\)/);
  assert.match(css, /\.panel\s*\{[\s\S]*background:\s*var\(--app-surface\)/);
  assert.doesNotMatch(css, /padding:\s*48px 24px/);
  const baseShell = css.match(/(?:^|\})\s*\.foundation-shell\s*\{([^{}]*)\}/)?.[1] ?? "";
  assert.match(baseShell, /padding:\s*0 0 48px/);
  assert.doesNotMatch(baseShell, /--shell-inline/);
});

test("account styles still map to app semantics instead of declaring another palette", async () => {
  const css = await readFile(accountCss, "utf8");

  assert.match(css, /--hooma-text:\s*var\(--app-text\)/);
  assert.match(css, /--hooma-muted:\s*var\(--app-text-secondary\)/);
  assert.match(css, /--hooma-border:\s*var\(--app-line-strong\)/);
  assert.doesNotMatch(css, /:root\[data-theme="light"\]\s*\{[\s\S]*--hooma-bg/);
  assert.doesNotMatch(css, /:root\[data-theme="light"\]\s+\.panel/);
});

test("account chrome keeps its safe-area geometry while Light Mode changes only color", async () => {
  const css = await readFile(accountCss, "utf8");
  const root = css.match(/:root\s*\{([\s\S]*?)\}/)?.[1] ?? "";
  const topbar = css.match(/\.hooma-topbar\s*\{([^{}]*)\}/)?.[1] ?? "";

  assert.match(root, /--hooma-chrome-bg:\s*#070808/);
  assert.match(css, /\.hooma-topbar\s*\{[\s\S]*background:\s*var\(--hooma-chrome-bg\)/);
  assert.doesNotMatch(topbar, /--shell-inline|margin-inline/);
  assert.match(topbar, /padding-top:\s*max\(8px, env\(safe-area-inset-top, 0px\)\)/);
  assert.match(topbar, /padding-bottom:\s*10px/);
  assert.match(topbar, /--hooma-ui-page-inline/);
  assert.doesNotMatch(topbar, /--hooma-ui-lane-/);
  assert.match(
    css,
    /\.hooma-profile-trigger\s*\{[\s\S]*background:\s*var\(--hooma-chrome-surface\)/,
  );
  assert.match(css, /\.hooma-account-menu\s*\{[\s\S]*color:\s*var\(--hooma-chrome-text\)/);
});

test("Light Mode converts shell chrome and every major domain owner to light surfaces", async () => {
  const [account, light] = await Promise.all([
    readFile(accountCss, "utf8"),
    readFile(lightCss, "utf8"),
  ]);

  assert.match(account, /--hooma-chrome-bg:\s*#070808/);
  assert.match(light, /\.hooma-topbar[\s\S]*background:\s*var\(--hooma-ui-surface\)/);
  const navigation = await readFile(
    new URL("../packages/ui/src/navigation/bottom-nav.css", import.meta.url),
    "utf8",
  );
  assert.match(navigation, /\.hooma-bottom-nav\s*\{[^}]*background:\s*var\(--hooma-ui-surface\)/);
  assert.match(
    navigation,
    /\.hooma-bottom-nav__item--active\s*\{[^}]*color:\s*var\(--hooma-ui-accent-text\)/,
  );

  for (const selector of [
    ".play-page",
    ".hooma-page",
    ".athletes-page",
    ".teams-page",
    ".gamers-page",
    ".watch-page",
    ".ride-page",
    ".pitch-page",
    ".place-page",
    ".requests-page",
    ".gear-up-page",
    ".public-profile-page",
    ".admin-control-room",
  ]) {
    assert.ok(light.includes(selector), `missing complete Light Mode owner: ${selector}`);
  }
});

test("Light Mode fixes the exact Play and HOOMA regressions", async () => {
  const css = await readFile(lightCss, "utf8");

  assert.match(css, /\.play-page \.play-view-tabs[\s\S]*background:\s*var\(--hooma-ui-subtle\)/);
  assert.match(
    css,
    /\.play-page \.play-view-tab\.is-active[\s\S]*background:\s*var\(--hooma-ui-surface\)/,
  );
  assert.match(css, /\.play-looking-options button[\s\S]*background:\s*var\(--hooma-ui-subtle\)/);
  assert.match(
    css,
    /\.pickup-match-card-meta__going[\s\S]*color:\s*var\(--hooma-ui-text-meta\) !important/,
  );
  assert.match(css, /\.play-event-card__ball[\s\S]*color:\s*#8a6500 !important/);
  assert.match(css, /\.hooma-page[\s\S]*\.panel[\s\S]*background:\s*var\(--hooma-ui-surface\)/);
  assert.match(
    css,
    /\.hooma-page[\s\S]*\.hooma-discovery-card[\s\S]*color:\s*var\(--hooma-ui-text-description\)/,
  );
  assert.match(
    css,
    /\.hooma-page \.hooma-domain-card[\s\S]*background:\s*var\(--hooma-ui-surface\)/,
  );
});

test("Light preserves the premium dark Passport card and stats treatment", async () => {
  const [profile, light] = await Promise.all([
    readFile(profileCss, "utf8"),
    readFile(lightCss, "utf8"),
  ]);

  assert.doesNotMatch(profile, /\.public-profile-hero\b/);
  assert.match(profile, /\.hooma-passport-card\s*\{[\s\S]*background:\s*#070808/);
  assert.match(profile, /\.hooma-passport-card h1\s*\{[\s\S]*color:\s*#fff/);
  assert.match(profile, /\.hooma-passport-card__handle\s*\{[\s\S]*color:\s*#5ce1ff/);
  assert.match(profile, /\.hooma-passport-card__ovr\s*\{[\s\S]*color:\s*#ffd200/);
  assert.match(profile, /\.hooma-passport-stats\s*\{[\s\S]*background:\s*#0b0b0b/);
  assert.doesNotMatch(light, /\.hooma-passport-card\s*\{/);
  assert.doesNotMatch(light, /\.hooma-passport-stats\s*[,\{]/);
});

test("Light shared section titles retain HOOMA gold", async () => {
  const [theme, light] = await Promise.all([
    readFile(themeCss, "utf8"),
    readFile(lightCss, "utf8"),
  ]);

  assert.match(theme, /\.eyebrow\s*\{[^}]*color:\s*var\(--app-gold\)/);
  assert.match(theme, /:root\[data-theme="light"\][\s\S]*--app-gold:\s*#8a6500/);
  assert.doesNotMatch(light, /:root\[data-theme="light"\] \.eyebrow\s*\{/);
});

test("Light owns application surfaces while media artwork stays domain-owned", async () => {
  const root = new URL("../", import.meta.url);
  const light = await readFile(lightCss, "utf8");
  const protectedMediaSurfaces = new Set([
    "gamer-disputes.css: .gamer-dispute-evidence-grid img, .gamer-dispute-proof-missing",
    "hooma-membership.css: .hooma-member-avatar",
    "profile.css: .hooma-passport-card",
    "profile.css: .hooma-passport-card__photo",
    "profile.css: .hooma-passport-stats",
    "athletes-photo-board.css: .athletes-photo-board__delete",
    "athletes-photo-board.css: .athletes-photo-board__delete-confirm",
    "athletes-photo-board.css: .athletes-photo-board__delete-error",
    "athletes-photo-board.css: .athletes-photo-board__photo-error, .athletes-photo-board__photo-loading",
    "communities.css: .hooma-card-media",
    "communities.css: .hooma-hq-logo, .hooma-preview-logo",
    "community-media.css: .hooma-card-logo",
    "formation-builder-pitch.css: .formation-pitch--stadium",
    "formation-builder-pitch.css: .formation-pitch--stadium::before",
    "formation-builder-pitch.css: .formation-pitch--stadium::after",
    "formation-builder-pitch.css: .formation-pitch__surface",
    "formation-builder-pitch.css: .formation-slot__marker--game",
    "formation-builder-pitch.css: .formation-slot__position",
    "formation-builder-pitch.css: .formation-slot__name",
    "formation-builder-pitch.css: .formation-bench-player__portrait",
    "play-player-listing.css: .play-player-card__portrait, .play-sheet__avatar",
    "play.css: .pickup-match-card-pro__pitch-mark",
    "play.css: .formation-pitch",
    "play.css: .formation-slot__marker",
    "watch-event-detail.css: .watch-event-detail__venue-image",
    "watch-event-detail.css: .watch-event-detail__venue-placeholder",
    "gamers.css: .gamer-card-portrait-panel",
    "gamers.css: .gamer-avatar",
    "gamers.css: .gamer-card-portrait-panel .gamer-open-badge",
    "page-banner.css: .page-banner__frame",
    "page-banner.css: .page-banner__controls",
    "pitch-detail.css: .pitch-hero",
    "pitch.css: .pitch-ticket__photo",
    "pitch.css: .pitch-ticket__photo > img",
    "pitch.css: .pitch-detail-gallery",
    "place-gallery.css: .place-gallery__arrow",
    "places.css: .place-venue-badge",
    "rides.css: .ride-offer-card__media, .ride-detail-card__photo, .ride-recent-card__media, .ride-recent-card__avatar",
    "rides.css: .ride-map-preview",
    "rides.css: .ride-map-preview__image",
    "TeamLineupPitch.css: .team-lineup-field",
    "TeamLineupPitch.css: .team-lineup-field::after",
    "TeamLineupPitch.css: .team-lineup-avatar",
    "TeamLineupPitch.css: .team-lineup-nameplate",
    "TeamLineupPitch.css: .team-lineup-empty",
    "TeamLineupPitch.css: .team-lineup-empty-mark",
    "team-media.css: .team-media-banner",
    "team-media.css: .team-media-banner__overlay",
    "teams.css: .team-profile-badge",
    "watch.css: .watch-ticket__photo-panel",
    "watch.css: .watch-ticket__photo-panel img",
  ]);
  const files = (
    await Promise.all([
      cssFiles(new URL("apps/web/src/", root)),
      cssFiles(new URL("packages/frontend/src/", root)),
      cssFiles(new URL("packages/ui/src/", root)),
    ])
  ).flat();
  const darkBackground =
    /(?:background|background-color)\s*:[^;]*(?:#0[0-9a-f]{5}|#1[0-9a-f]{5}|rgba?\(\s*(?:[0-3]?\d)[,\s]+(?:[0-3]?\d)[,\s]+(?:[0-3]?\d))/i;
  const uncovered = [];
  const preservedMedia = [];

  for (const file of files) {
    const source = await readFile(file, "utf8");
    for (const match of source.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
      const [selector, body] = match.slice(1);
      if (!darkBackground.test(body)) continue;
      const surface = `${path.basename(file.pathname)}: ${selector.trim().replace(/\s+/g, " ")}`;
      if (protectedMediaSurfaces.has(surface)) {
        preservedMedia.push(surface);
        continue;
      }
      const classes = [...selector.matchAll(/\.([a-zA-Z0-9_-]+)/g)].map((item) => item[1]);
      if (classes.length > 0 && !classes.some((className) => light.includes(`.${className}`))) {
        uncovered.push(surface);
      }
    }
  }

  assert.ok(files.length >= 56, `expected the complete CSS inventory, received ${files.length}`);
  assert.deepEqual(preservedMedia.sort(), [...protectedMediaSurfaces].sort());
  assert.deepEqual(uncovered, []);
  assert.doesNotMatch(light, /\.team-lineup-field\s*\{[^}]*background:\s*#(?:fff|ffffff)/i);
  assert.doesNotMatch(light, /\.gamer-card-portrait-panel\s*\{[^}]*background:\s*#(?:fff|ffffff)/i);
});
