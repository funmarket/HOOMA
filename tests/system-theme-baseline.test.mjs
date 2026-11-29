import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const themeCss = new URL("../apps/web/src/theme.css", import.meta.url);
const themeRuntime = new URL("../apps/web/src/settings/theme.ts", import.meta.url);
const indexHtml = new URL("../apps/web/index.html", import.meta.url);

test("System and explicit Dark inherit one palette", async () => {
  const [css, runtime, html] = await Promise.all([
    readFile(themeCss, "utf8"),
    readFile(themeRuntime, "utf8"),
    readFile(indexHtml, "utf8"),
  ]);

  assert.match(runtime, /dataset\.appearance = mode/);
  assert.match(html, /document\.documentElement\.dataset\.appearance = mode/);
  assert.match(css, /:root\s*\{[\s\S]*--hooma-ui-bg:\s*#000000/);
  assert.doesNotMatch(css, /:root\[data-appearance="system"\]/);
  assert.doesNotMatch(css, /:root\[data-appearance="dark"\]/);
});

test("System dark uses the same charcoal canvas before and after app startup", async () => {
  const [css, runtime, html] = await Promise.all([
    readFile(themeCss, "utf8"),
    readFile(themeRuntime, "utf8"),
    readFile(indexHtml, "utf8"),
  ]);
  assert.match(css, /--hooma-ui-bg:\s*#000000/);
  assert.match(runtime, /resolved === "light" \? "#f8fafc" : "#000000"/);
  assert.match(html, /<meta name="theme-color" content="#000000"/);
});

test("canonical typography scale matches the approved readable sizes", async () => {
  const css = await readFile(themeCss, "utf8");
  assert.match(css, /--type-title:\s*24px/);
  assert.match(css, /--type-section:\s*20px/);
  assert.match(css, /--type-card:\s*17px/);
  assert.match(css, /--type-body:\s*16px/);
  assert.match(css, /--type-subtitle:\s*14px/);
  assert.match(css, /--type-caption:\s*12px/);
  assert.match(css, /--type-nav:\s*12px/);
  assert.match(css, /--hooma-ui-control-label:\s*1rem/);
  assert.match(css, /--hooma-ui-control-line:\s*1\.375/);
});

test("Dark uses gold for brand accents and Volt Lime for controls", async () => {
  const css = await readFile(themeCss, "utf8");
  assert.match(css, /:root\s*\{[\s\S]*--app-gold:\s*#e8c36a/);
  assert.match(css, /:root\s*\{[\s\S]*--hooma-ui-accent:\s*#a3e635/);
  assert.match(css, /:root\s*\{[\s\S]*--hooma-ui-text:\s*#e3e3e3/);
});
