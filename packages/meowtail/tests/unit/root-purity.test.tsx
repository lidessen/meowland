import { expect, test } from "bun:test";
import { existsSync, readFileSync, statSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { createRuntime, h } from "meowjsx";
import { renderToHtmlWithRuntime } from "meowjsx/web";
import { Alert, AlertTitle } from "../../src/components/alert";
import {
  AlertDialog,
  AlertDialogContent,
  AlertDialogTitle,
} from "../../src/components/alert-dialog";
import { Badge } from "../../src/components/badge";
import { Button } from "../../src/components/button";
import { Card } from "../../src/components/card";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "../../src/components/dialog";
import { DialogHeaderTitle } from "../../src/components/dialog-header";
import { Drawer, DrawerContent } from "../../src/components/drawer";
import { Grid } from "../../src/components/grid";
import { Inline } from "../../src/components/inline";
import { RiskConfirmation, RiskConfirmationAction } from "../../src/components/risk-confirmation";
import { Stack } from "../../src/components/stack";
import { Toast, ToastAction, ToastRegion } from "../../src/components/toast";

const sourceRoot = resolve(import.meta.dir, "../../src");
const distRoot = resolve(import.meta.dir, "../../dist/src");

/** Bare packages the root graph must never pull in. */
const forbiddenPackage =
  /^(?:lucide(?:\/|$)|shiki(?:\/|$)|@shikijs\/|marked(?:\/|$)|pele(?:\/|$)|tailwindcss(?:\/|$))/;

function resolveModule(from: string, specifier: string): string | undefined {
  if (!specifier.startsWith(".")) return undefined;
  const base = resolve(dirname(from), specifier);
  const candidates = [
    base,
    `${base}.ts`,
    `${base}.tsx`,
    `${base}.js`,
    join(base, "index.ts"),
    join(base, "index.tsx"),
    join(base, "index.js"),
  ];
  return candidates.find((candidate) => existsSync(candidate) && statSync(candidate).isFile());
}

/** Static and dynamic imports reachable from one entry without executing any code. */
function moduleGraph(entry: string): { files: string[]; bare: string[] } {
  const files = new Set<string>();
  const bare: string[] = [];
  const queue = [entry];
  while (queue.length) {
    const file = queue.pop()!;
    if (files.has(file)) continue;
    files.add(file);
    const text = readFileSync(file, "utf8");
    const specifiers = [
      ...[
        ...text.matchAll(/\b(?:import|export)\s+(?:type\s+)?[^;'"]*?\bfrom\s+["']([^"']+)["']/g),
      ].map((match) => match[1]!),
      ...[...text.matchAll(/\bimport\s+["']([^"']+)["']/g)].map((match) => match[1]!),
      ...[...text.matchAll(/\bimport\s*\(\s*["']([^"']+)["']\s*\)/g)].map((match) => match[1]!),
    ];
    for (const specifier of specifiers) {
      if (!specifier.startsWith(".")) {
        bare.push(specifier);
        continue;
      }
      const next = resolveModule(file, specifier);
      if (!next) throw new Error(`Cannot resolve ${specifier} from ${file}`);
      queue.push(next);
    }
  }
  return { files: [...files], bare };
}

function forbiddenEdges(entry: string, root: string): string[] {
  const graph = moduleGraph(entry);
  const edges: string[] = [];
  for (const specifier of graph.bare) {
    if (forbiddenPackage.test(specifier)) edges.push(`package:${specifier}`);
    if (specifier.startsWith("meowtail/")) edges.push(`entry:${specifier}`);
  }
  for (const file of graph.files) {
    const relative = file.slice(root.length + 1).replaceAll("\\", "/");
    if (relative.startsWith("chat/")) edges.push(`file:${relative}`);
    if (relative.startsWith("content/")) edges.push(`file:${relative}`);
    if (relative.startsWith("registry/")) edges.push(`file:${relative}`);
    if (relative.startsWith("tailwind/")) edges.push(`file:${relative}`);
    if (relative === "icons/icon.tsx" || relative === "icons/icon.js")
      edges.push(`file:${relative}`);
  }
  return edges;
}

test("the root source graph never reaches chat, content, icons/icon or optional engines", () => {
  const graph = moduleGraph(resolve(sourceRoot, "index.ts"));
  expect(graph.files.length).toBeGreaterThan(40);
  expect(forbiddenEdges(resolve(sourceRoot, "index.ts"), sourceRoot)).toEqual([]);
});

test("the built root graph has zero static or dynamic edges to forbidden modules", () => {
  const entry = resolve(distRoot, "index.js");
  const graph = moduleGraph(entry);
  expect(graph.files.length).toBeGreaterThan(40);
  expect(forbiddenEdges(entry, distRoot)).toEqual([]);
  expect(graph.bare).not.toContain("lucide");
  expect(graph.bare).not.toContain("marked");
  expect(graph.bare).not.toContain("shiki");
  expect(graph.bare).not.toContain("pele");
  expect(graph.bare).not.toContain("tailwindcss");
});

const render = (node: unknown) => renderToHtmlWithRuntime(createRuntime(), node as never);

test("core components emit complete option attributes and slots without createMeowtail", () => {
  const button = render(
    h(Button, { variant: "outline", tone: "danger", size: "small" }, "Continue"),
  );
  expect(button).toContain('data-slot="button"');
  expect(button).toContain('data-option-button-variant="outline"');
  expect(button).toContain('data-option-button-tone="danger"');
  expect(button).toContain('data-option-button-size="small"');
  expect(button).not.toMatch(/\s(?:variant|tone|size)="/);

  const card = render(h(Card, { variant: "surface" }));
  expect(card).toContain('data-slot="card"');
  expect(card).toContain('data-option-card-variant="surface"');
  expect(card).not.toMatch(/\svariant="/);

  const badge = render(h(Badge, { tone: "accent" }, "New"));
  expect(badge).toContain('data-slot="badge"');
  expect(badge).toContain('data-option-badge-tone="accent"');
  expect(badge).not.toMatch(/\stone="/);

  const alert = render(
    h(Alert, { tone: "danger", layout: "bar", marker: "none" }, h(AlertTitle, {}, "Failed")),
  );
  expect(alert.match(/data-option-alert-tone="danger"/g)).toHaveLength(2);
  expect(alert).toContain('data-option-alert-layout="bar"');
  expect(alert).toContain('data-option-alert-marker="none"');
  expect(alert).toContain('data-slot="alert-title"');
});

test("composed parts keep the combined data-meowcss-part and the primary slot", () => {
  const toast = render(h(Toast, {}, h(ToastAction, { variant: "outline" }, "Retry")));
  expect(toast).toMatch(
    /<button(?=[^>]*data-slot="toast-action")(?=[^>]*data-meowcss-part="button")(?=[^>]*data-option-button-variant="outline")[^>]*>/,
  );

  const dialog = render(
    h(
      Dialog,
      { open: true },
      h(
        DialogContent,
        { keepMounted: true },
        h(
          DialogHeader,
          {},
          h(DialogTitle, { render: (part) => h(DialogHeaderTitle, { ...part }) }, "Confirm"),
        ),
      ),
    ),
  );
  expect(dialog).toMatch(
    /<h2(?=[^>]*data-slot="dialog-title")(?=[^>]*data-meowcss-part="dialog-header-title")[^>]*>Confirm<\/h2>/,
  );

  const drawer = render(h(Drawer, { open: true }, h(DrawerContent, {}, "Navigation")));
  expect(drawer).toMatch(
    /<dialog(?=[^>]*data-slot="drawer-content")(?=[^>]*data-meowcss-part="dialog-content")[^>]*>/,
  );

  const alertDialog = render(
    h(
      AlertDialog,
      { open: true },
      h(AlertDialogContent, {}, h(AlertDialogTitle, {}, "Delete workspace?")),
    ),
  );
  expect(alertDialog).toMatch(
    /<dialog(?=[^>]*data-slot="alert-dialog-content")(?=[^>]*data-meowcss-part="dialog-content")[^>]*>/,
  );

  const risk = render(
    h(
      RiskConfirmation,
      { open: true, acknowledged: false },
      h(RiskConfirmationAction, {}, "Delete workspace"),
    ),
  );
  expect(risk).toMatch(
    /<div(?=[^>]*data-slot="risk-confirmation")(?=[^>]*data-meowcss-part="dialog alert-dialog")[^>]*>/,
  );
  expect(risk).toMatch(
    /<button(?=[^>]*data-slot="risk-confirmation-action")(?=[^>]*data-meowcss-part="button alert-dialog-action")[^>]*>/,
  );
});

test("zero-CSS structural guarantees hold for layout, toast region and drawer", () => {
  const stack = render(h(Stack, { gap: "panel" }, "A"));
  expect(stack).toContain("gap:var(--ui-space-panel, 24px)");
  const defaultStack = render(h(Stack, {}, "A"));
  expect(defaultStack).toContain("gap:var(--ui-space-section, 20px)");
  const inline = render(h(Inline, { gap: "group" }, "A"));
  expect(inline).toContain("gap:var(--ui-space-group, 8px)");
  const grid = render(h(Grid, { gap: "section", rowGap: "group" }, "A"));
  expect(grid).toContain("gap:var(--ui-space-section, 20px)");
  expect(grid).toContain("row-gap:var(--ui-space-group, 8px)");

  const region = render(h(ToastRegion, { side: "top", align: "start" }));
  expect(region).toContain("position:fixed");
  expect(region).toContain("display:flex");
  expect(region).toContain("flex-direction:column");
  expect(region).toContain("gap:var(--ui-space-group, 8px)");
  expect(region).toContain("top:var(--ui-space-panel, 24px)");
  expect(region).toContain("inset-inline-start:var(--ui-space-panel, 24px)");

  const drawer = render(h(Drawer, { open: true }, h(DrawerContent, {}, "Navigation")));
  expect(drawer).toContain("position:fixed");
  expect(drawer).toContain("inset:0 auto 0 0");

  const overridden = render(
    h(
      ToastRegion,
      { side: "top", align: "start", style: { gap: "12px", position: "absolute" } },
      "Toast",
    ),
  );
  expect(overridden).toContain("gap:12px");
  expect(overridden).toContain("position:absolute");
  expect(overridden).not.toContain("gap:var(--ui-space-group, 8px)");

  const drawerOverride = render(
    h(Drawer, { open: true }, h(DrawerContent, { style: { width: "400px" } }, "Navigation")),
  );
  expect(drawerOverride).toContain("width:400px");
  expect(drawerOverride).not.toContain("width:min(300px, 86vw)");

  const stackOverride = render(
    h(Stack, { gap: "section", style: { gap: "12px", display: "grid" } }, "A"),
  );
  expect(stackOverride).toContain("gap:12px");
  expect(stackOverride).not.toContain("gap:var(--ui-space-section, 20px)");
  expect(stackOverride).toContain("display:flex");
  expect(stackOverride).not.toContain("display:grid");
});
