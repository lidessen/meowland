import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { auditCSS } from "meowcss";
import { h } from "meowjsx";
import { renderToHtml } from "meowjsx/web";
import { AssistantMark, Icon, IconSource, iconNames, MeowlandMark } from "../../../src/icons";
import {
  MEOWLAND_LOGO_HALO_PATHS,
  MEOWLAND_LOGO_PATHS,
  MEOWLAND_LOGO_VIEW_BOX,
} from "../../../src/icons/meowland-logo-data";
import { Search } from "../../../src/icons/lucide";
import { defineMeowtailTheme, logoTokens, standardAuditRules } from "../../../src/theme";

function parseSvgPaths(svg: string): Array<Record<string, string>> {
  return [...svg.matchAll(/<path\s+([^>]*?)\s*\/?>/g)].map((match) =>
    Object.fromEntries(
      [...match[1]!.matchAll(/([a-z-]+)="([^"]*)"/g)].map((attr) => [attr[1]!, attr[2]!]),
    ),
  );
}

function readElementPaths(
  elements: Iterable<{ attributes: Iterable<{ name: string; value: string | null }> }>,
): Array<Record<string, string | null>> {
  return [...elements].map((element) =>
    Object.fromEntries([...element.attributes].map((attr) => [attr.name, attr.value])),
  );
}

async function readOfficialLogoSvgs(): Promise<{ lightSvg: string; darkSvg: string }> {
  const [lightSvg, darkSvg] = await Promise.all([
    Bun.file(
      new URL("../../../../../apps/docs/content/assets/meowland-logo-a.svg", import.meta.url),
    ).text(),
    Bun.file(
      new URL("../../../../../apps/docs/content/assets/meowland-logo-c.svg", import.meta.url),
    ).text(),
  ]);
  return { lightSvg, darkSvg };
}

test("meowland-logo-data matches official light A and dark C SVG assets verbatim", async () => {
  const { lightSvg, darkSvg } = await readOfficialLogoSvgs();

  expect(lightSvg.match(/viewBox="([^"]+)"/)?.[1]).toBe(MEOWLAND_LOGO_VIEW_BOX);
  expect(darkSvg.match(/viewBox="([^"]+)"/)?.[1]).toBe(MEOWLAND_LOGO_VIEW_BOX);

  const lightPaths = parseSvgPaths(lightSvg);
  const darkPaths = parseSvgPaths(darkSvg);
  expect(lightPaths).toHaveLength(15);
  expect(darkPaths).toHaveLength(27);

  const haloPaths = darkPaths.slice(0, 6);
  const maskPaths = darkPaths.slice(6, 12);
  const darkForeground = darkPaths.slice(12);

  expect(haloPaths.map((path) => path.d)).toEqual([...MEOWLAND_LOGO_HALO_PATHS]);
  expect(maskPaths.map((path) => path.d)).toEqual([...MEOWLAND_LOGO_HALO_PATHS]);
  for (const halo of haloPaths) {
    expect(halo.fill).toBe("#FDF9F0");
    expect(halo.stroke).toBe("#FDF9F0");
    expect(halo["stroke-width"]).toBe("28");
    expect(halo["stroke-linejoin"]).toBe("round");
    expect(halo["stroke-linecap"]).toBe("round");
  }
  for (const mask of maskPaths) {
    expect(mask.fill).toBe("#111111");
  }
  expect(lightPaths).toEqual(MEOWLAND_LOGO_PATHS.map((path) => ({ ...path })));
  expect(darkForeground).toEqual(MEOWLAND_LOGO_PATHS.map((path) => ({ ...path })));
});

test("MeowlandMark and AssistantMark render unified artwork and preserve exports", async () => {
  const { lightSvg, darkSvg } = await readOfficialLogoSvgs();
  const lightPaths = parseSvgPaths(lightSvg);
  const darkPaths = parseSvgPaths(darkSvg);
  expect(lightPaths).toHaveLength(15);
  expect(darkPaths).toHaveLength(27);

  const markHtml = renderToHtml(<MeowlandMark className="brand-mark" />);
  const assistantHtml = renderToHtml(<AssistantMark className="avatar-mark" />);

  expect(markHtml).toContain('<svg class="brand-mark"');
  expect(markHtml).toContain(`viewBox="${MEOWLAND_LOGO_VIEW_BOX}"`);
  expect(markHtml).toContain('<g class="meowland-mark-halo" display="none">');
  expect(markHtml).not.toContain("M17.5 42");
  expect(markHtml).not.toContain("meowland-mark-silhouette");
  expect(markHtml.match(/<svg\b/g)).toHaveLength(1);
  expect(markHtml.match(/<path\b/g)).toHaveLength(27);

  expect(assistantHtml).toContain('<svg class="meow-assistant-mark avatar-mark"');
  expect(assistantHtml).toContain(`viewBox="${MEOWLAND_LOGO_VIEW_BOX}"`);
  expect(assistantHtml).toContain('<g class="meowland-mark-halo" display="none">');
  expect(assistantHtml).not.toContain("assistant-mark-disc");
  expect(assistantHtml).not.toContain("assistant-mark-glyph");
  expect(assistantHtml).not.toContain("M17.5 42");
  expect(assistantHtml.match(/<svg\b/g)).toHaveLength(1);
  expect(assistantHtml.match(/<path\b/g)).toHaveLength(27);

  const markPaths = parseSvgPaths(markHtml);
  const assistantPaths = parseSvgPaths(assistantHtml);
  expect(markPaths).toHaveLength(27);
  expect(assistantPaths).toHaveLength(27);
  expect(markPaths).toEqual(darkPaths);
  expect(assistantPaths).toEqual(darkPaths);
  expect(markPaths.slice(12)).toEqual(lightPaths);
  expect(assistantPaths.slice(12)).toEqual(lightPaths);

  const window = new Window({ url: "http://localhost/" });
  try {
    for (const html of [markHtml, assistantHtml]) {
      window.document.body.innerHTML = html;
      const svg = window.document.querySelector("svg");
      expect(svg?.getAttribute("viewBox")).toBe(MEOWLAND_LOGO_VIEW_BOX);
      const halo = svg?.querySelector(":scope > g.meowland-mark-halo");
      expect(halo?.getAttribute("display")).toBe("none");
      expect(readElementPaths(halo?.querySelectorAll(":scope > path") ?? [])).toEqual(
        darkPaths.slice(0, 12),
      );
      expect(readElementPaths(svg?.querySelectorAll(":scope > path") ?? [])).toEqual(lightPaths);
    }
  } finally {
    window.close();
  }

  expect(logoTokens.ink.name).toBe("--meowland-logo-ink");
});

test("theme CSS toggles .meowland-mark-halo cleanly between light A and dark C", () => {
  const css = defineMeowtailTheme().cssText;

  expect(auditCSS(css, standardAuditRules)).toEqual([]);
  expect(css).not.toContain(".meowland-mark-silhouette");
  expect(css).not.toContain(".assistant-mark-disc");
  expect(css).not.toContain(".assistant-mark-glyph");

  const markHtml = renderToHtml(<MeowlandMark />);
  const assistantHtml = renderToHtml(<AssistantMark />);
  const haloDisplays = (
    rootAttrs: Record<string, string>,
    bodyHtml: string,
    prefersColorScheme: "light" | "dark" = "light",
  ) => {
    const window = new Window({
      url: "http://localhost/",
      settings: { device: { prefersColorScheme } },
    });
    const style = window.document.createElement("style");
    style.textContent = css;
    window.document.head.appendChild(style);
    for (const [name, value] of Object.entries(rootAttrs)) {
      window.document.documentElement.setAttribute(name, value);
    }
    window.document.body.innerHTML = bodyHtml;
    const result = [...window.document.querySelectorAll(".meowland-mark-halo")].map(
      (element) => window.getComputedStyle(element).display,
    );
    window.close();
    return result;
  };

  expect(
    haloDisplays(
      { "data-meowcss-theme": "meowtail", "data-meowcss-color-scheme": "light" },
      markHtml + assistantHtml,
    ),
  ).toEqual(["none", "none"]);
  expect(
    haloDisplays(
      { "data-meowcss-theme": "meowtail", "data-meowcss-color-scheme": "dark" },
      markHtml + assistantHtml,
    ),
  ).toEqual(["inline", "inline"]);
  expect(
    haloDisplays(
      { "data-meowcss-theme": "meowtail", "data-meowcss-color-scheme": "auto" },
      markHtml + assistantHtml,
      "light",
    ),
  ).toEqual(["none", "none"]);
  expect(
    haloDisplays(
      { "data-meowcss-theme": "meowtail", "data-meowcss-color-scheme": "auto" },
      markHtml + assistantHtml,
      "dark",
    ),
  ).toEqual(["inline", "inline"]);
  expect(
    haloDisplays(
      { "data-meowcss-theme": "meowtail", "data-meowcss-color-scheme": "light" },
      `<div data-meowcss-color-scheme="dark">${markHtml}</div>`,
    ),
  ).toEqual(["inline"]);
  expect(
    haloDisplays(
      { "data-meowcss-theme": "meowtail", "data-meowcss-color-scheme": "dark" },
      `<div data-meowcss-color-scheme="light">${markHtml}</div>`,
    ),
  ).toEqual(["none"]);
  expect(
    haloDisplays(
      { "data-meowcss-color-scheme": "dark" },
      `<div data-meowcss-theme="meowtail">${markHtml}</div>`,
    ),
  ).toEqual(["inline"]);
  expect(
    haloDisplays(
      { "data-meowcss-color-scheme": "auto" },
      `<div data-meowcss-theme="meowtail">${markHtml}</div>`,
      "dark",
    ),
  ).toEqual(["inline"]);
  expect(
    haloDisplays(
      { "data-meowcss-color-scheme": "auto" },
      `<div data-meowcss-theme="meowtail">${markHtml}</div>`,
      "light",
    ),
  ).toEqual(["none"]);
  expect(
    haloDisplays(
      { "data-meowcss-theme": "meowtail", "data-meowcss-color-scheme": "dark" },
      `<div data-meowcss-color-scheme="auto">${markHtml}</div>`,
      "light",
    ),
  ).toEqual(["none"]);
  expect(
    haloDisplays(
      { "data-meowcss-theme": "meowtail", "data-meowcss-color-scheme": "light" },
      `<div data-meowcss-color-scheme="auto">${markHtml}</div>`,
      "dark",
    ),
  ).toEqual(["inline"]);
});

test("functional icons allow caller sizing and theme styling and are decorative by default", () => {
  for (const name of iconNames) {
    const html = renderToHtml(<Icon name={name} size={16} />);
    expect(html).toContain('width="16"');
    expect(html).toContain('stroke="currentColor"');
    // SVG presentation attributes provide standalone defaults; inline CSS would
    // prevent the active theme from setting optical weight and alignment.
    expect(html).not.toContain("style=");
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain('focusable="false"');
  }
});

test("meaningful standalone icons expose their accessible label", () => {
  const html = renderToHtml(<Icon name="file-text" label="Document" className="document-icon" />);
  expect(html).toContain('role="img"');
  expect(html).toContain('aria-label="Document"');
  expect(html).toContain('class="meow-icon document-icon"');
  expect(html).not.toContain("aria-hidden");
});

test("caller icon data renders through the shared functional frame", () => {
  const html = renderToHtml(<IconSource source={Search} size={16} />);
  expect(html).toContain('<svg class="meow-icon"');
  expect(html).toContain('width="16"');
  expect(html).toContain('d="m21 21-4.34-4.34"');
  expect(html).toContain('aria-hidden="true"');
  expect(html).not.toContain("data-icon");
});

test("caller icon data can expose an accessible label", () => {
  const html = renderToHtml(<IconSource source={Search} label="Search" className="search-icon" />);
  expect(html).toContain('role="img"');
  expect(html).toContain('aria-label="Search"');
  expect(html).toContain('class="meow-icon search-icon"');
  expect(html).not.toContain("aria-hidden");
});

test("the icon guide gives every semantic icon exactly one intent", async () => {
  const guide = await Bun.file(new URL("../../../src/icons/README.md", import.meta.url)).text();
  const section = guide.slice(guide.indexOf("## Which icon where"));
  const rows = [...section.matchAll(/^\|[^|\n]+\|\s*`([a-z-]+)`\s*\|$/gm)].map((match) => match[1]);
  // One row per icon: a second row would give one picture two meanings.
  expect(new Set(rows).size).toBe(rows.length);
  expect([...rows].sort()).toEqual([...iconNames].sort());
  // "Open elsewhere" has one icon; the synonym was removed from the set.
  expect(iconNames).not.toContain("external-link" as never);
});
