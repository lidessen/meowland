import { createRequire } from "node:module";
import { createServer, type Server } from "node:http";
import { readFile } from "node:fs/promises";
import { dirname, extname, join, normalize, resolve } from "node:path";
import { expect, test } from "@playwright/test";

const packages = resolve(import.meta.dirname, "../../../..");
const imports: Record<string, string> = {};
const packageNames = ["meowjsx", "meowcss", "meowtail"];

const mimeTypes: Record<string, string> = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
};

function renderPage(headStyles: string): string {
  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <title>Meowtail Static theme smoke</title>
  <script type="importmap">${JSON.stringify({ imports })}</script>
  ${headStyles}
</head>
<body>
  <main id="app"></main>
  <div id="boundary" data-meowcss-boundary>
    <button id="boundary-button" data-slot="button" type="button">Outside Scope</button>
  </div>
  <script type="module">
    import * as UI from "meowtail";
    import { render } from "meowjsx/web";
    import { signal, derived } from "meowjsx";
    import { tagged, tags } from "meowjsx/tags";
    import { css } from "meowcss";
    import { mountStyles } from "meowcss/web";

    window.addEventListener("override", () => mountStyles(document, css\`
      :where([data-slot="button"]) { background-color: rgb(220, 38, 38); }
    \`));
    const { p, span } = tags;
    const {
      Stack,
      Inline,
      Card,
      CardHeader,
      CardTitle,
      CardContent,
      Button,
      Toggle, Switch, SwitchInput, SwitchTrack, SwitchThumb, Tabs, TabsList, TabsIndicator, TabsTab, Input,
      Badge,
      Alert,
      AlertTitle,
    } = tagged(UI);

    const count = signal(0);
    const label = derived(() => "Clicks: " + count.value);
    const pressed = signal(false);

    render(
      Stack(
        { gap: "section" },
        Card(
          CardHeader(CardTitle("Zero-Build Prototype")),
          CardContent(
            Inline(
              { gap: "group" },
              Button(
                { id: "inc", onClick: () => { count.value += 1; } },
                "Increment",
              ),
              Toggle(
                {
                  id: "toggle",
                  pressed,
                  onPressedChange: (next) => { pressed.value = next; },
                },
                "Pin",
              ),
              Badge({ id: "badge", tone: "accent" }, "New"),
            ),
            p({ id: "count" }, label),
            Alert({ id: "alert", tone: "info" }, AlertTitle("Ready")),
            span({ id: "realm-ok" }, String(Boolean(globalThis[Symbol.for("meowjsx.realm")] && globalThis[Symbol.for("meowcss.realm")]))),
            Switch({ defaultChecked: true }, SwitchInput({ "aria-label": "Notifications" }), SwitchTrack(SwitchThumb())),
            Input({ id: "field" }),
            Tabs({ defaultValue: "one" }, TabsList(TabsTab({ value: "one" }, "One"), TabsIndicator())),
          ),
        ),
      ),
      document.getElementById("app"),
    );
  </script>
</body>
</html>`;
}

let server: Server;
let baseUrl = "";
let activeHtml = "";

test.beforeAll(async () => {
  for (const name of packageNames) {
    const manifest = JSON.parse(await readFile(join(packages, name, "package.json"), "utf8"));
    for (const [key, entry] of Object.entries<string | { import: string }>(manifest.exports)) {
      const file = typeof entry === "string" ? entry : entry.import;
      if (file?.endsWith(".js")) imports[name + key.slice(1)] = "/" + name + file.slice(1);
    }
  }
  const vendor = new Map<string, string>();
  const dom = createRequire(import.meta.url).resolve("@floating-ui/dom/package.json");
  for (const key of ["dom", "core", "utils", "utils/dom"]) {
    const [pkg, subpath] = key.split("/");
    const path = createRequire(dom).resolve("@floating-ui/" + pkg + "/package.json");
    const manifest = JSON.parse(await readFile(path, "utf8"));
    const entry = manifest.exports[subpath ? "./" + subpath : "."].import;
    const url = "/vendor/" + key + ".mjs";
    imports["@floating-ui/" + key] = url;
    vendor.set(url, join(dirname(path), entry.default ?? entry));
  }
  server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    const dependency = vendor.get(url.pathname);
    if (dependency) {
      res.writeHead(200, { "content-type": mimeTypes[".js"] });
      res.end(await readFile(dependency));
      return;
    }
    if (url.pathname === "/") {
      res.writeHead(200, { "content-type": mimeTypes[".html"] });
      res.end(activeHtml);
      return;
    }
    const [, name, dir] = url.pathname.split("/");
    if (packageNames.includes(name) && dir === "dist") {
      const relative = normalize(url.pathname);
      try {
        const data = await readFile(join(packages, relative));
        res.writeHead(200, {
          "content-type": mimeTypes[extname(relative)] ?? "application/octet-stream",
        });
        res.end(data);
      } catch {
        res.writeHead(404);
        res.end("Not found");
      }
      return;
    }
    res.writeHead(404);
    res.end("Not found");
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const address = server.address();
  if (!address || typeof address === "string") throw new Error("Failed to bind smoke server");
  baseUrl = `http://127.0.0.1:${address.port}`;
});

test.afterAll(async () => {
  await new Promise<void>((done, fail) => server.close((err) => (err ? fail(err) : done())));
});

function trackErrors(page: import("@playwright/test").Page) {
  const errors: string[] = [];
  const warnings: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
    if (msg.type() === "warning" && /realm|twice|dual/i.test(msg.text())) {
      warnings.push(msg.text());
    }
  });
  return { errors, warnings };
}

test("headless controls share one runtime without stylesheets", async ({ page }) => {
  activeHtml = renderPage("");
  const { errors, warnings } = trackErrors(page);

  await page.goto(baseUrl);
  expect(errors).toEqual([]);
  await expect(page.locator("#count")).toHaveText("Clicks: 0");
  await expect(page.locator("#realm-ok")).toHaveText("true");
  expect(await page.evaluate(() => document.styleSheets.length)).toBe(0);
  await page.click("#inc");
  await page.click("#inc");
  await expect(page.locator("#count")).toHaveText("Clicks: 2");

  await page.click("#toggle");
  await expect(page.locator("#toggle")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#toggle")).toHaveAttribute("data-pressed", "");

  expect(errors).toEqual([]);
  expect(warnings).toEqual([]);
});

test("one link switches from wireframe to standard to pine and accepts host rules", async ({
  page,
}) => {
  activeHtml = renderPage('<link rel="stylesheet" href="/meowtail/dist/themes/base.css">');
  const { errors, warnings } = trackErrors(page);
  await page.goto(baseUrl);
  expect(errors).toEqual([]);
  const button = page.locator("#inc");
  await expect(button).toBeVisible();
  await page.click("#toggle");
  await page.keyboard.press("Tab");
  await button.focus();
  const track = page.locator('[data-slot="switch-track"][data-checked]');
  const indicator = page.locator('[data-slot="tabs-indicator"]');
  for (const target of [indicator, track])
    await expect(target).toHaveCSS("background-color", "rgb(10, 10, 10)");
  await expect(page.locator("#toggle")).toHaveCSS("background-color", "rgb(221, 221, 221)");
  await expect(button).toHaveCSS("outline-style", "solid");
  await expect(button).toHaveCSS("outline-color", "rgb(0, 0, 0)");
  for (const selector of [
    "#inc",
    "#field",
    "#toggle",
    '[data-slot="card"]',
    '[data-slot="switch-track"]',
  ]) {
    const target = page.locator(selector);
    await expect(target).toHaveCSS("border-top-left-radius", "0px");
    await expect(target).toHaveCSS("box-shadow", "none");
  }
  await expect(page.locator('[data-slot="switch-thumb"]')).toHaveCSS("box-shadow", "none");
  await expect(button).toHaveCSS("height", "32px");
  expect((await page.locator("#boundary-button").boundingBox())!.height).toBeLessThan(32);
  const switchTheme = async (name: string) =>
    page.evaluate(
      (name) =>
        new Promise<void>((resolve, reject) => {
          const link = document.querySelector("link")!;
          link.onload = () => resolve();
          link.onerror = () => reject(new Error(name));
          link.href = "/meowtail/dist/themes/" + name + ".css";
        }),
      name,
    );
  const token = (name: string) =>
    page.evaluate(
      (name) => getComputedStyle(document.documentElement).getPropertyValue(name).trim(),
      name,
    );
  expect(await token("--ui-surface-canvas")).toBe("#ffffff");
  expect(await token("--ui-surface-fill")).toBe("#f5f5f5");
  expect(await token("--ui-line-edge")).toBe("#e5e5e5");
  expect(await token("--ui-line-divider")).toBe("#e5e5e5");
  expect(await token("--ui-line-control")).toBe("#8e8e8e");
  expect(await token("--ui-line-control-hover")).toBe("#000000");
  expect(await token("--ui-state-focus")).toBe("#000000");
  expect(await token("--ui-action-danger")).toBe("#c81e1e");
  expect(await token("--ui-status-danger")).toBe("#c81e1e");
  expect(await token("--ui-type-body")).toBe("13px");
  expect(await token("--ui-control-regular")).toBe("32px");
  expect(await token("--ui-shadow-float")).not.toBe("none");
  expect(await token("--ui-shadow-sheet")).not.toBe("none");
  await page.evaluate(() => {
    document.documentElement.setAttribute("data-option-meowtail-density", "comfortable");
  });
  await expect(button).toHaveCSS("height", "36px");
  expect(await token("--ui-type-body")).toBe("14px");
  await page.evaluate(() => {
    document.documentElement.removeAttribute("data-option-meowtail-density");
  });
  await expect(button).toHaveCSS("height", "32px");
  await page.setViewportSize({ width: 390, height: 844 });
  expect(await token("--ui-space-panel")).toBe("16px");
  expect(await token("--ui-radius-dialog")).toBe("0px");
  await page.emulateMedia({ colorScheme: "dark" });
  expect(await token("--ui-surface-canvas")).toBe("#141414");
  expect(await token("--ui-surface-fill")).toBe("#262626");
  expect(await token("--ui-line-edge")).toBe("#2e2e2e");
  expect(await token("--ui-line-divider")).toBe("#2e2e2e");
  expect(await token("--ui-line-control")).toBe("#6e6e6e");
  expect(await token("--ui-line-control-hover")).toBe("#ffffff");
  expect(await token("--ui-state-focus")).toBe("#ffffff");
  expect(await token("--ui-action-danger")).toBe("#f87171");
  expect(await token("--ui-status-danger")).toBe("#f87171");
  for (const target of [indicator, track])
    await expect(target).toHaveCSS("background-color", "rgb(250, 250, 250)");
  await page.emulateMedia({ colorScheme: "light" });
  await switchTheme("standard");
  for (const target of [indicator, track])
    await expect(target).toHaveCSS("background-color", "rgb(37, 99, 235)");
  await expect(button).toHaveCSS("border-top-left-radius", "10px");
  await expect(button).not.toHaveCSS("box-shadow", "none");
  expect(await token("--ui-terminal-reference")).toBe("#6741d9");
  await expect(page.locator("#alert")).not.toHaveCSS("background-color", "rgba(0, 0, 0, 0)");
  await switchTheme("pine");
  await expect(button).toHaveCSS("border-top-left-radius", "8px");
  await expect(button).not.toHaveCSS("background-color", "rgb(10, 10, 10)");
  expect(await token("--ui-surface-canvas")).toBe("#f7f8f5");
  await page.evaluate(() => {
    window.dispatchEvent(new Event("override"));
  });
  await expect(button).toHaveCSS("background-color", "rgb(220, 38, 38)");
  expect(errors).toEqual([]);
  expect(warnings).toEqual([]);
});
