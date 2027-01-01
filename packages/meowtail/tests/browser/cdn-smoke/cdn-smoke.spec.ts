import { createServer, type Server } from "node:http";
import { readFile } from "node:fs/promises";
import { extname, join, normalize, resolve } from "node:path";
import { expect, test } from "@playwright/test";

const distDir = resolve(import.meta.dir, "../../../dist");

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
  <title>Meowtail Zero-Build CDN Smoke</title>
  ${headStyles}
</head>
<body>
  <main id="app"></main>
  <div id="boundary" data-meowcss-boundary>
    <button id="boundary-button" data-slot="button" type="button">Outside Scope</button>
  </div>
  <script type="module">
    import * as UI from "/dist/cdn.js";
    const {
      render,
      tagged,
      tags,
      signal,
      derived,
      css,
      cx,
      defineOptions,
      defineTokens,
      defineTheme,
      themeAttributes,
      layer,
      layerOrder,
      mountStyles,
      applyTheme,
      Theme,
    } = UI;

    const { p, span } = tags;
    const {
      Stack,
      Inline,
      Card,
      CardHeader,
      CardTitle,
      CardContent,
      Button,
      Toggle,
      Badge,
      Alert,
      AlertTitle,
    } = tagged(UI);

    const cdnExtras = css\`
      .cdn-note {
        font-style: italic;
      }
    \`;
    mountStyles(document, cdnExtras);

    const meowcssExportsOk = [
      css,
      cx,
      defineOptions,
      defineTokens,
      defineTheme,
      themeAttributes,
      layer,
      layerOrder,
      mountStyles,
      applyTheme,
      Theme,
    ].every((fn) => typeof fn === "function");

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
              Badge({ id: "badge", tone: "accent" }, "CDN"),
            ),
            p({ id: "count", className: cx("cdn-note") }, label),
            Alert({ id: "alert", tone: "info" }, AlertTitle("Ready")),
            span({ id: "realm-ok" }, String(Boolean(globalThis[Symbol.for("meowjsx.realm")] && globalThis[Symbol.for("meowcss.realm")]))),
            span({ id: "meowcss-ok" }, String(meowcssExportsOk)),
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
  server = createServer(async (req, res) => {
    const url = new URL(req.url ?? "/", "http://127.0.0.1");
    if (url.pathname === "/") {
      res.writeHead(200, { "content-type": mimeTypes[".html"] });
      res.end(activeHtml);
      return;
    }
    if (url.pathname.startsWith("/dist/")) {
      const relative = normalize(url.pathname.slice("/dist/".length));
      if (relative.startsWith("..")) {
        res.writeHead(403);
        res.end("Forbidden");
        return;
      }
      try {
        const data = await readFile(join(distDir, relative));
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

test("state 1: 0 CSS true headless interactive behavior with single realm", async ({ page }) => {
  activeHtml = renderPage("");
  const { errors, warnings } = trackErrors(page);

  await page.goto(baseUrl);
  await expect(page.locator("#count")).toHaveText("Clicks: 0");
  await expect(page.locator("#realm-ok")).toHaveText("true");
  await expect(page.locator("#meowcss-ok")).toHaveText("true");
  await expect(page.locator("#count")).toHaveCSS("font-style", "italic");

  await page.click("#inc");
  await page.click("#inc");
  await expect(page.locator("#count")).toHaveText("Clicks: 2");

  await page.click("#toggle");
  await expect(page.locator("#toggle")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("#toggle")).toHaveAttribute("data-pressed", "");

  expect(errors).toEqual([]);
  expect(warnings).toEqual([]);
});

test("state 2: styles.css only resolves baseline --ui-* tokens with no IACVT and keeps boundary isolation", async ({
  page,
}) => {
  activeHtml = renderPage('<link rel="stylesheet" href="/dist/styles.css" />');
  const { errors, warnings } = trackErrors(page);

  await page.goto(baseUrl);
  await expect(page.locator("#inc")).toBeVisible();

  const metrics = await page.evaluate(() => {
    const rootStyle = getComputedStyle(document.documentElement);
    const button = document.getElementById("inc")!;
    const buttonStyle = getComputedStyle(button);
    const boundaryButton = document.getElementById("boundary-button")!;
    const alert = document.getElementById("alert")!;
    const alertStyle = getComputedStyle(alert);
    return {
      canvas: rootStyle.getPropertyValue("--ui-surface-canvas").trim(),
      ink: rootStyle.getPropertyValue("--ui-ink-primary").trim(),
      actionPrimary: rootStyle.getPropertyValue("--ui-action-primary").trim(),
      controlRegular: rootStyle.getPropertyValue("--ui-control-regular").trim(),
      terminalRef: rootStyle.getPropertyValue("--ui-terminal-reference").trim(),
      buttonBg: buttonStyle.backgroundColor,
      buttonColor: buttonStyle.color,
      buttonHeight: button.getBoundingClientRect().height,
      alertAccent: getComputedStyle(alert).getPropertyValue("--alert-accent").trim(),
      alertBg: alertStyle.backgroundColor,
      boundaryHeight: boundaryButton.getBoundingClientRect().height,
    };
  });

  expect(metrics.canvas).toBe("#fafafa");
  expect(metrics.ink).toBe("#0a0a0a");
  expect(metrics.actionPrimary).toBe("#0a0a0a");
  expect(metrics.controlRegular).toBe("36px");
  expect(metrics.terminalRef).toBe("#6741d9");
  expect(metrics.buttonBg).toBe("rgb(10, 10, 10)");
  expect(metrics.buttonColor).toBe("rgb(255, 255, 255)");
  expect(metrics.buttonHeight).toBeGreaterThanOrEqual(35);
  expect(metrics.alertAccent).not.toBe("");
  expect(metrics.alertBg).not.toBe("rgba(0, 0, 0, 0)");
  // Boundary stops @scope component rules so the button inside keeps native browser height.
  expect(metrics.boundaryHeight).toBeLessThan(metrics.buttonHeight);
  expect(errors).toEqual([]);
  expect(warnings).toEqual([]);
});

for (const order of ["styles-then-pine", "pine-then-styles"] as const) {
  test(`state 3: themes/pine.css overrides styles.css cleanly (${order})`, async ({ page }) => {
    const links =
      order === "styles-then-pine"
        ? '<link rel="stylesheet" href="/dist/styles.css" /><link rel="stylesheet" href="/dist/themes/pine.css" />'
        : '<link rel="stylesheet" href="/dist/themes/pine.css" /><link rel="stylesheet" href="/dist/styles.css" />';
    activeHtml = renderPage(links);
    const { errors, warnings } = trackErrors(page);

    await page.goto(baseUrl);
    await expect(page.locator("#inc")).toBeVisible();

    const pine = await page.evaluate(() => {
      const rootStyle = getComputedStyle(document.documentElement);
      const buttonStyle = getComputedStyle(document.getElementById("inc")!);
      return {
        canvas: rootStyle.getPropertyValue("--ui-surface-canvas").trim(),
        actionPrimary: rootStyle.getPropertyValue("--ui-action-primary").trim(),
        buttonBg: buttonStyle.backgroundColor,
        radiusLg: rootStyle.getPropertyValue("--ui-radius-lg").trim(),
      };
    });

    expect(pine.canvas).toBe("#f7f8f5");
    expect(pine.actionPrimary).not.toBe("#0a0a0a");
    expect(pine.buttonBg).not.toBe("rgb(10, 10, 10)");
    expect(pine.radiusLg).toBe("8px");
    expect(errors).toEqual([]);
    expect(warnings).toEqual([]);
  });
}

test("state 4: unlayered host CSS overrides layered meowtail styles cleanly", async ({ page }) => {
  activeHtml = renderPage(`
    <link rel="stylesheet" href="/dist/styles.css" />
    <link rel="stylesheet" href="/dist/themes/pine.css" />
    <style>
      :root { --ui-accent-base: rgb(147, 51, 234); }
      button#inc { background-color: rgb(220, 38, 38); color: rgb(255, 255, 255); }
    </style>
  `);
  const { errors, warnings } = trackErrors(page);

  await page.goto(baseUrl);
  await expect(page.locator("#inc")).toBeVisible();

  const overridden = await page.evaluate(() => {
    const rootStyle = getComputedStyle(document.documentElement);
    const buttonStyle = getComputedStyle(document.getElementById("inc")!);
    return {
      accentBase: rootStyle.getPropertyValue("--ui-accent-base").trim(),
      buttonBg: buttonStyle.backgroundColor,
      buttonColor: buttonStyle.color,
      pineCanvas: rootStyle.getPropertyValue("--ui-surface-canvas").trim(),
    };
  });

  expect(overridden.accentBase).toBe("rgb(147, 51, 234)");
  expect(overridden.buttonBg).toBe("rgb(220, 38, 38)");
  expect(overridden.buttonColor).toBe("rgb(255, 255, 255)");
  // Unrelated theme tokens remain active.
  expect(overridden.pineCanvas).toBe("#f7f8f5");
  expect(errors).toEqual([]);
  expect(warnings).toEqual([]);
});
