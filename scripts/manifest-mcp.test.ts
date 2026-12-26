import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { join, resolve } from "node:path";
import { buildComponentManifest, formatComponentManifest } from "./manifest";

const root = resolve(import.meta.dir, "..");
describe("component manifest", () => {
  test("covers the registered catalog and matches the generated file", async () => {
    const entries = await buildComponentManifest(root);
    const registry = await readFile(join(root, "packages/meowtail/src/registry/index.ts"), "utf8");
    const catalog = /export const meowtailComponents\s*=\s*\[([\s\S]*?)\]\s*as const/.exec(
      registry,
    )![1]!;
    const symbols = catalog
      .split(",")
      .map((item) => item.trim().split(".").pop()!)
      .filter(Boolean)
      .sort();
    expect(entries.map((entry) => entry.symbol).sort()).toEqual(symbols);
    expect(new Set(entries.map((entry) => entry.name)).size).toBe(entries.length);
    for (const entry of entries) {
      expect(entry.status).toBeTruthy();
      expect(entry.parts.length).toBeGreaterThan(0);
      expect(Array.isArray(entry.props)).toBe(true);
      expect(Array.isArray(entry.behaviors)).toBe(true);
      expect(Array.isArray(entry.keyboard)).toBe(true);
      for (const prop of entry.props) {
        expect(prop.type).toBeTruthy();
        expect(["signal", "fixed", "unknown"]).toContain(prop.liveness);
      }
    }
    const markdown = entries.find((entry) => entry.name === "assistant-markdown")!;
    expect(markdown.props.find((prop) => prop.name === "text")?.liveness).toBe("signal");
    const sources = entries.find((entry) => entry.name === "sources")!;
    expect(sources.options.variant).toEqual({ values: ["list", "disclosure"], default: "list" });
    expect(sources.props.find((prop) => prop.name === "items")?.optional).toBe(false);
    const choice = entries.find((entry) => entry.name === "select")!;
    expect(choice.behaviors).toEqual([
      "createListbox",
      "isEditableTarget",
      "isTypeaheadKey",
      "uniqueListboxItems",
    ]);
    expect(choice.props.find((prop) => prop.name === "value")?.liveness).toBe("signal");
    expect(choice.examples).toContain("choice-select-grouped");
    expect(entries.find((entry) => entry.name === "autocomplete")?.behaviors).toEqual([
      "createListbox",
      "uniqueListboxItems",
    ]);
    expect(entries.find((entry) => entry.name === "combobox")?.behaviors).toEqual([
      "createListbox",
      "uniqueListboxItems",
    ]);
    expect(entries.find((entry) => entry.name === "button")?.options.variant).toEqual({
      values: ["solid", "soft", "outline", "quiet"],
      default: "solid",
    });
    expect(entries.find((entry) => entry.name === "button")?.options.tone).toEqual({
      values: ["neutral", "accent", "danger"],
      default: "neutral",
    });
    expect(entries.find((entry) => entry.name === "button")?.agentActions).toEqual([
      "press",
      "focus",
    ]);
    const keyboard = (name: string) => entries.find((entry) => entry.name === name)?.keyboard;
    expect(keyboard("button")).toEqual([
      { keys: ["Enter", "Space"], action: "Activate the default button when it is available." },
    ]);
    expect(keyboard("context-menu")?.[0]?.keys).toEqual(["ContextMenu", "Shift+F10"]);
    expect(keyboard("context-menu")?.slice(1)).toEqual(keyboard("menu")?.slice(2));
    expect(entries.find((entry) => entry.name === "input")?.agentActions).toContain("setValue");
    expect(entries.find((entry) => entry.name === "input")?.dataAttributes).toEqual([
      "data-disabled",
      "data-invalid",
      "data-readonly",
      "data-required",
    ]);
    const raw = await readFile(
      join(root, "packages/meowtail/registry/components-manifest.json"),
      "utf8",
    );
    expect(raw).toBe(formatComponentManifest(entries));
    expect(JSON.parse(raw)).toEqual(entries);
  });
});
