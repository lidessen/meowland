import { describe, expect, test } from "bun:test";
import { resolve } from "node:path";
import type { StoryEntry } from "meowbook";
import { discoverStories } from "meowbook/bun";
import { buildCatalog } from "../catalog";
import { kebabCase, readStorySource, sceneName, storyCoverage, styleAxes } from "meowbook/catalog";
import config from "../meowbook.config";

function story(overrides: Partial<StoryEntry> & { id: string }): StoryEntry {
  return {
    title: overrides.id,
    file: `/stories/${overrides.id}.stories.tsx`,
    exportName: "Story",
    line: 1,
    ...overrides,
  };
}

describe("the component catalog", () => {
  test("each reference page has a story in the documentation gallery", async () => {
    const root = resolve(import.meta.dir, "../../..");
    const stories = await discoverStories(config);
    const sources = new Map(
      await Promise.all(
        stories.map(async (entry) => [entry.id, await readStorySource(root, entry)] as const),
      ),
    );
    const catalog = buildCatalog(stories, (entry) => {
      const source = sources.get(entry.id);
      return source?.render?.code ?? source?.code;
    });
    expect(
      catalog.components
        .filter((entry) => storyCoverage(entry).totalCount === 0)
        .map(({ title }) => title),
    ).toEqual([]);
  });

  test("a story with a component becomes a component page", () => {
    const catalog = buildCatalog([
      story({
        id: "button",
        title: "Button · Actions",
        component: "Button",
        group: "Basic controls",
      }),
    ]);
    const component = catalog.components.find((entry) => entry.title === "Button");
    expect(component).toBeDefined();
    expect(component!.slug).toBe("button");
    expect(component!.path).toBe("components/button");
    expect(component!.stories).toHaveLength(1);
    expect(component!.meta?.name).toBe("button");
  });

  test("injected function metadata supplies stable identity, parts and style axes", () => {
    const registry = [
      {
        name: "ActionButton",
        meta: {
          name: "action-button",
          parts: ["root", "label"],
          style: {
            options: { axes: { tone: ["quiet", "loud"] } },
            defaults: { tone: "quiet" },
          },
        },
      },
    ] as const;
    const catalog = buildCatalog(
      [story({ id: "action-button", component: "ActionButton", group: "Actions" })],
      () => undefined,
      registry,
    );
    const component = catalog.components.find((entry) => entry.title === "ActionButton");
    expect(component?.slug).toBe("action-button");
    expect(component?.meta?.parts).toEqual(["root", "label"]);
    expect(styleAxes(component?.meta?.style)).toEqual([
      { axis: "tone", choices: ["quiet", "loud"], default: "quiet" },
    ]);
  });

  test("a story without a component gets no page of its own", () => {
    const catalog = buildCatalog([
      story({ id: "code-block", title: "Code block · Language", group: "Content" }),
    ]);
    expect(
      catalog.components.some((entry) => entry.stories.some((it) => it.id === "code-block")),
    ).toBe(false);
    expect(catalog.navigation.some((group) => group.label === "Composition examples")).toBe(false);
    expect("examples" in catalog).toBe(false);
  });

  test("a scene is named by its topic in the playground", () => {
    expect(sceneName("Theme Workbench · Form and metric cards")).toBe("Theme Workbench");
  });

  test("every story of a component lands on that component page", () => {
    const catalog = buildCatalog([
      story({ id: "button", component: "Button", group: "Basic controls" }),
      story({ id: "button-sizes", component: "Button", group: "Basic controls" }),
      story({ id: "badge", component: "Badge", group: "Basic controls" }),
    ]);
    const button = catalog.components.find((entry) => entry.title === "Button");
    expect(button?.stories.map((entry) => entry.id)).toEqual(["button", "button-sizes"]);
  });

  test("a component name without registered metadata still gets a page", () => {
    const catalog = buildCatalog([story({ id: "icons", component: "IconSource" })]);
    const component = catalog.components.find((entry) => entry.title === "IconSource");
    expect(component).toBeDefined();
    expect(component!.meta).toBeUndefined();
    expect(component!.slug).toBe("icon-source");
  });

  test("a component without stories borrows the stories that draw it most", () => {
    const sources: Record<string, string> = {
      form: "<Fieldset><FieldsetLegend>Name</FieldsetLegend><Switch checked /><Switch /></Fieldset>",
      settings: "h(Switch, { checked: true })",
      scene: "<Switch />",
      other: "<SwitchGroup />",
    };
    const catalog = buildCatalog(
      [
        story({ id: "scene", group: "Scenes" }),
        story({ id: "form", component: "Field", group: "Forms" }),
        story({ id: "settings", component: "Card", group: "Content" }),
        story({ id: "other", component: "Badge", group: "Basic controls" }),
      ],
      (entry) => sources[entry.id],
    );
    const component = catalog.components.find((entry) => entry.title === "Switch");
    expect(component?.stories).toEqual([]);
    expect(component?.usedIn.map((entry) => entry.id)).toEqual(["form", "settings", "scene"]);
    expect(component?.group).toBe("Forms");
  });

  test("coverage counts stories independently of the recorded contract status", () => {
    const registry = [
      { name: "Own", meta: { name: "own", parts: ["root"] }, status: "Stable" },
      { name: "Borrowed", meta: { name: "borrowed", parts: ["root"] }, status: "Beta" },
      { name: "Uncovered", meta: { name: "uncovered", parts: ["root"] } },
    ] as const;
    const catalog = buildCatalog(
      [story({ id: "own", component: "Own" }), story({ id: "scene" })],
      (entry) => (entry.id === "scene" ? "<Borrowed />" : undefined),
      registry,
    );
    const own = catalog.components.find((entry) => entry.title === "Own")!;
    const borrowed = catalog.components.find((entry) => entry.title === "Borrowed")!;
    const uncovered = catalog.components.find((entry) => entry.title === "Uncovered")!;
    expect(storyCoverage(own)).toEqual({ ownStoryCount: 1, borrowedCount: 0, totalCount: 1 });
    expect(storyCoverage(borrowed)).toEqual({ ownStoryCount: 0, borrowedCount: 1, totalCount: 1 });
    expect(storyCoverage(uncovered)).toEqual({ ownStoryCount: 0, borrowedCount: 0, totalCount: 0 });
    expect(own.status).toBe("Stable");
    expect(borrowed.status).toBe("Beta");
    expect(uncovered.status).toBe("Experimental");
  });

  test("a registered part without a component borrows the stories that cover it", () => {
    const registry = [
      {
        name: "SectionSteps",
        meta: { name: "section-steps", parts: ["root"] },
        status: "Beta",
      },
    ] as const;
    const catalog = buildCatalog(
      [story({ id: "assistant", component: "AssistantView", covers: ["section-steps"] })],
      () => undefined,
      registry,
    );
    const steps = catalog.components.find((entry) => entry.slug === "section-steps");
    expect(steps?.title).toBe("SectionSteps");
    expect(steps?.usedIn.map((entry) => entry.id)).toEqual(["assistant"]);
  });

  test("the registry contributes the components no story covers", () => {
    const catalog = buildCatalog([story({ id: "button", component: "Button" })]);
    const withoutStories = catalog.components.filter(
      (entry) => entry.stories.length === 0 && entry.group === "Components without examples",
    );
    expect(withoutStories.length).toBeGreaterThan(0);
    expect(withoutStories.every((entry) => entry.meta)).toBe(true);
  });

  test("a registry component the stories do not cover keeps its display name", () => {
    const catalog = buildCatalog([story({ id: "button", component: "Button" })]);
    const covered = catalog.components.find((entry) => entry.slug === "app-bar");
    expect(covered?.title).toBe("AppBar");
    expect(covered?.path).toBe("components/app-bar");
  });

  test("the sidebar groups follow the order the stories declare", () => {
    const catalog = buildCatalog([
      story({ id: "button", component: "Button", group: "Basic controls", groupOrder: 10 }),
      story({ id: "alert", component: "Alert", group: "Overlays and feedback", groupOrder: 30 }),
    ]);
    expect(catalog.navigation.map((group) => group.label)).toEqual([
      "Basic controls",
      "Overlays and feedback",
      "Components without examples",
    ]);
  });

  test("every component has its own path", () => {
    const catalog = buildCatalog([
      story({ id: "button", component: "Button" }),
      story({ id: "toolbar", component: "Toolbar" }),
    ]);
    const paths = catalog.components.map((entry) => entry.path);
    expect(new Set(paths).size).toBe(paths.length);
  });
});

describe("the style axes of component metadata", () => {
  test("metadata with axes reports its choices and default", () => {
    const catalog = buildCatalog([story({ id: "button", component: "Button" })]);
    const button = catalog.components.find((entry) => entry.title === "Button");
    const axes = styleAxes(button?.meta?.style);
    const variant = axes.find((axis) => axis.axis === "variant");
    expect(variant?.choices).toContain("solid");
    expect(variant?.default).toBe("solid");
  });

  test("metadata without axes reports none", () => {
    expect(styleAxes(undefined)).toEqual([]);
  });
});

describe("the kebab case of a name", () => {
  test("a display name becomes a URL segment", () => {
    expect(kebabCase("ItemGroup")).toBe("item-group");
    expect(kebabCase("Brand icons")).toBe("brand-icons");
    expect(kebabCase("MessageList")).toBe("message-list");
  });
});
