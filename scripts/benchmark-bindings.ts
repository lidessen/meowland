import { chromium } from "@playwright/test";
import { resolve } from "node:path";

const entry = resolve(import.meta.dir, "benchmark-bindings.fixture.tsx");
const built = await Bun.build({
  entrypoints: [entry],
  target: "browser",
  format: "iife",
  minify: true,
});
if (!built.success) throw new Error(built.logs.map((log) => log.message).join("\n"));
const content = await built.outputs[0]!.text();
const channel = process.env.PLAYWRIGHT_CHANNEL || undefined;
const browser = await chromium.launch({ headless: true, channel });
const errors: string[] = [];
try {
  const page = await browser.newPage();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.setContent('<!doctype html><html><body><main id="app"></main></body></html>');
  await page.addScriptTag({ content });
  const results = await page.evaluate(() =>
    (globalThis as unknown as { __bench: () => unknown }).__bench(),
  );
  if (errors.length) throw new Error(errors.join("\n"));
  const meta = { os: process.platform, arch: process.arch, bun: Bun.version };
  console.log(JSON.stringify({ ...meta, chromium: browser.version(), results }, null, 2));
} finally {
  await browser.close();
}
