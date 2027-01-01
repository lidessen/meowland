import { describe, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "meowjsx";
import { partSlot } from "meowjsx/runtime";
import { renderToHtmlWithRuntime } from "meowjsx/web";
import {
  Button,
  Calendar,
  Callout,
  CalloutBody,
  CalloutTitle,
  Command,
  CommandContent,
  Dialog,
  DialogContent,
  Drawer,
  DrawerContent,
  HoverCard,
  HoverCardContent,
  HoverCardTrigger,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Pagination,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Slider,
  SliderControl,
  SliderThumb,
  SliderTrack,
  SliderValue,
  Switch,
  SwitchInput,
  SwitchLabel,
  SwitchThumb,
  SwitchTrack,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTab,
  Toast,
  ToastAction,
  ToastClose,
  ToastDescription,
  ToastTitle,
  Toggle,
  TokenInput,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "../../../src/index";
import { ConversationLatest } from "../../../src/chat/index";
import { MermaidDiagram, Sources } from "../../../src/content";
import { createMeowtail } from "../../../src/registry";
import { baseChart } from "../../../src/theme/shared/base-content";
import { getPresetDecorationStyles, getPresetUiTokenValues } from "../../../src/theme/tokens";
import {
  basePreset,
  baseUiTokenValues,
  baseUiTokens,
  chatStyles,
  defineMeowtailTheme,
  doodlePreset,
  doodleUiTokenValues,
  irisPreset,
  irisUiTokenValues,
  journalPreset,
  journalUiTokenValues,
  meowPreset,
  meowUiTokenValues,
  ottrPreset,
  ottrUiTokenValues,
  pinePreset,
  pineUiTokenValues,
  standardPreset,
  standardUiTokenValues,
} from "../../../src/theme/index";

type RGB = [number, number, number];

function parseColor(value: string): { rgb: RGB; alpha: number } {
  const hex = /^#([\da-f]{2})([\da-f]{2})([\da-f]{2})$/i.exec(value);
  if (hex)
    return {
      rgb: [
        Number.parseInt(hex[1]!, 16),
        Number.parseInt(hex[2]!, 16),
        Number.parseInt(hex[3]!, 16),
      ],
      alpha: 1,
    };
  const rgb = /^rgb\((\d+) (\d+) (\d+)(?: \/ ([\d.]+)%)?\)$/.exec(value);
  if (!rgb) throw new Error(`Unreadable color ${value}`);
  return {
    rgb: [Number(rgb[1]!), Number(rgb[2]!), Number(rgb[3]!)],
    alpha: rgb[4] ? Number(rgb[4]) / 100 : 1,
  };
}
const rgb = (value: string): RGB => parseColor(value).rgb;
function luminance([r, g, b]: RGB): number {
  const channel = (value: number) => {
    const c = value / 255;
    return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}
function contrast(a: RGB, b: RGB): number {
  const [high, low] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (high! + 0.05) / (low! + 0.05);
}
function tint(fill: string, alpha: number, ground: string): RGB {
  const source = rgb(fill);
  const base = rgb(ground);
  return source.map((value, index) => value * alpha + base[index]! * (1 - alpha)) as RGB;
}

const runtime = createRuntime();
runtime.use(createMeowtail());
const render = (view: unknown) => renderToHtmlWithRuntime(runtime, view as never);
function inDom(html: string): Window {
  const window = new Window();
  window.document.body.innerHTML = html;
  return window;
}

describe("base theme tokens", () => {
  test("danger, dark selection, and thumb shadow carry the calibrated values", () => {
    expect(baseUiTokenValues.status.danger).toEqual(["#c81e1e", "#f87171"]);
    expect(baseUiTokenValues.action.danger).toEqual(["#c81e1e", "#f87171"]);
    expect(baseUiTokenValues.status.dangerSoft).toEqual([
      "rgb(200 30 30 / 6%)",
      "rgb(248 113 113 / 12%)",
    ]);
    expect(baseUiTokenValues.accent.selected).toEqual(["#dddddd", "#303030"]);
    expect(baseUiTokenValues.shadow.thumb).toEqual([
      "inset 0 0 0 1px #8e8e8e",
      "inset 0 0 0 1px #6e6e6e",
    ]);
    expect(baseUiTokenValues.radius.full).toBe("0px");
  });

  test("light danger passes AA on status and upload error tints", () => {
    const danger = baseUiTokenValues.status.danger[0];
    expect(contrast(rgb(danger), tint(danger, 0.1, "#ffffff"))).toBeGreaterThanOrEqual(4.5);
    const soft = parseColor(baseUiTokenValues.status.dangerSoft[0]);
    expect(soft.alpha).toBe(0.06);
    const uploadErrorTint = tint(baseUiTokenValues.status.danger[0], soft.alpha, "#ffffff");
    expect(contrast(rgb(danger), uploadErrorTint)).toBeGreaterThanOrEqual(4.5);
    for (const ground of ["#1a1a1a", "#202020"])
      expect(
        contrast(
          rgb(baseUiTokenValues.status.danger[1]),
          tint(baseUiTokenValues.status.danger[1], 0.1, ground),
        ),
      ).toBeGreaterThanOrEqual(4.5);
  });

  test("dark selected rows pass AA for secondary ink and remain a clear step off canvas and overlay", () => {
    const selected = baseUiTokenValues.accent.selected[1];
    const secondary = baseUiTokenValues.ink.secondary[1];
    expect(contrast(rgb(secondary), rgb(selected))).toBeGreaterThanOrEqual(4.5);
    expect(
      contrast(rgb(selected), rgb(baseUiTokenValues.surface.canvas[1])),
    ).toBeGreaterThanOrEqual(1.3);
    expect(
      contrast(rgb(selected), rgb(standardUiTokenValues.surface.overlay[1])),
    ).toBeGreaterThanOrEqual(1.2);
  });
});

describe("base chart contrast", () => {
  const raised = ["#ffffff", "#1a1a1a"] as const;
  const series = Object.values(baseChart);

  test("every light and dark series reaches 3:1 on its raised surface", () => {
    for (const [index, value] of series.entries()) {
      expect(
        contrast(rgb(value[0]), rgb(raised[0])),
        `series${index + 1} light`,
      ).toBeGreaterThanOrEqual(3);
      expect(
        contrast(rgb(value[1]), rgb(raised[1])),
        `series${index + 1} dark`,
      ).toBeGreaterThanOrEqual(3);
    }
  });

  test("series stay distinct in both schemes, especially series5 and series7", () => {
    expect(new Set(series.map((value) => value[0])).size).toBe(series.length);
    expect(new Set(series.map((value) => value[1])).size).toBe(series.length);
    for (const scheme of [0, 1] as const)
      expect(
        contrast(rgb(baseChart.series5[scheme]), rgb(baseChart.series7[scheme])),
      ).toBeGreaterThanOrEqual(1.5);
  });
});

describe("base theme decoration", () => {
  const decoration = getPresetDecorationStyles(baseUiTokens)!.text;
  const compact = decoration.replace(/\s+/g, "");

  test("concrete themes keep their tokens and do not receive base decoration or base chart", () => {
    const concrete = [
      ["standard", standardPreset, standardUiTokenValues],
      ["pine", pinePreset, pineUiTokenValues],
      ["journal", journalPreset, journalUiTokenValues],
      ["iris", irisPreset, irisUiTokenValues],
      ["meow", meowPreset, meowUiTokenValues],
      ["ottr", ottrPreset, ottrUiTokenValues],
      ["doodle", doodlePreset, doodleUiTokenValues],
    ] as const;
    expect(defineMeowtailTheme({ preset: basePreset }).cssText).toContain(decoration);
    for (const [name, preset, source] of concrete) {
      const cssText = defineMeowtailTheme({ preset, families: [chatStyles] }).cssText;
      expect(getPresetUiTokenValues(preset.ui), name).toBe(source);
      expect(cssText, name).not.toContain(decoration);
      expect(cssText, name).not.toContain("--ui-accent-selected: #303030;");
      expect(cssText, name).not.toContain("--ui-shadow-thumb: inset 0 0 0 1px #8e8e8e;");
      expect(cssText, name).not.toContain("--chart-series7: #929292;");
      expect(cssText, name).not.toContain("paint-order: stroke;");
      expect(source.accent.selected, name).not.toEqual(baseUiTokenValues.accent.selected);
      expect(source.shadow.thumb, name).not.toEqual(baseUiTokenValues.shadow.thumb);
      expect(source.status.danger, name).not.toEqual(baseUiTokenValues.status.danger);
    }
  });

  test("avatar circle override is gone", () => {
    expect(decoration).not.toContain('data-slot="avatar"');
    expect(decoration).not.toContain("border-radius: 50%");
  });

  test("selectors match the real component slots, attributes, and classes", () => {
    const overlays = render(
      h("div", null, [
        h(Dialog, { defaultOpen: true }, h(DialogContent, null, "Dialog")),
        h(
          Command,
          {
            open: true,
            items: [{ id: "one", label: "One" }],
            onOpenChange: () => {},
            onRun: () => {},
          },
          h(CommandContent, { keepMounted: true }),
        ),
        h(
          Popover,
          { defaultOpen: true },
          h(PopoverTrigger, null, "Open"),
          h(PopoverContent, { keepMounted: true }, "Popover"),
        ),
        h(
          HoverCard,
          { variant: "preview", defaultOpen: true },
          h(HoverCardTrigger, null, "Hover"),
          h(HoverCardContent, { keepMounted: true }, "Preview"),
        ),
        h(Drawer, { defaultOpen: true }, h(DrawerContent, null, "Drawer")),
        h(ConversationLatest, null, "Latest"),
      ]),
    );
    const overlayDom = inDom(overlays);
    for (const selector of [
      '[data-slot="dialog-content"]',
      '[data-slot="command-content"]',
      '[data-slot="popover-content"]',
      '[data-slot="hover-card"][data-option-hover-card-variant="preview"] > [data-slot="hover-card-content"]',
      '[data-slot="drawer-content"]',
      '[data-slot="conversation-latest"]',
    ])
      expect(overlayDom.document.querySelector(selector), selector).not.toBeNull();
    overlayDom.close();

    expect(partSlot({ component: "prompt-input", part: "suggestions" })).toBe(
      "prompt-input-suggestions",
    );
    for (const slot of [
      "dialog-content",
      "command-content",
      "popover-content",
      "hover-card-content",
      "prompt-input-suggestions",
      "conversation-latest",
      "drawer-content",
    ]) {
      expect(compact).toContain(`[data-slot="${slot}"]`);
      expect(compact).toContain(`[data-meowcss-part~="${slot}"]`);
    }
    expect(compact).toContain("border-inline-end:1pxsolidvar(--ui-line-edge)");
    expect(compact).not.toContain('data-slot="menu-content"]{border:1px');

    const toastHtml = render(
      h(
        Toast,
        null,
        h(ToastTitle, null, "Saved"),
        h(ToastDescription, null, "Everything is up to date."),
        h(ToastAction, null, "Undo"),
        h(ToastClose, null),
      ),
    );
    const toastDom = inDom(toastHtml);
    for (const selector of [
      '[data-slot="toast"]',
      '[data-slot="toast-action"]',
      '[data-slot="toast-close"]',
    ])
      expect(toastDom.document.querySelector(selector), selector).not.toBeNull();
    toastDom.close();

    const controlsHtml = render(
      h("div", null, [
        h(Button, { variant: "outline", tone: "neutral" }, "Outline"),
        h(
          Slider,
          { defaultValue: 30, "aria-label": "Volume" },
          h(SliderControl, null),
          h(SliderTrack, null),
          h(SliderThumb, null),
          h(SliderValue, null),
        ),
        h(
          Switch,
          { defaultChecked: false },
          h(SwitchInput, null),
          h(SwitchTrack, null, h(SwitchThumb, null)),
          h(SwitchLabel, null, "Off"),
        ),
        h(Toggle, { defaultPressed: true }, "Bold"),
        h(Calendar, {
          month: "2024-02",
          today: "2024-02-29",
          defaultValue: "2024-02-29",
        }),
        h(TokenInput, { value: ["ada"], items: [{ value: "ada", label: "Ada" }] }),
        h(Pagination, { page: 1, pageCount: 3, onPageChange: () => {} }),
      ]),
    );
    const controlDom = inDom(controlsHtml);
    for (const selector of [
      '[data-slot="button"][data-option-button-variant="outline"][data-option-button-tone="neutral"]',
      '[data-slot="slider-thumb"]',
      '[data-slot="switch-track"]:not([data-checked]) [data-slot="switch-thumb"]',
      '[data-slot="toggle"][data-pressed]',
      '[data-slot="calendar-day"][data-selected]:not([data-disabled])',
      '[data-slot="token-input-token"]',
      '[data-slot="pagination-page"][aria-current="page"]',
    ])
      expect(controlDom.document.querySelector(selector), selector).not.toBeNull();
    controlDom.close();
    expect(compact).toContain('data-option-button-variant="outline"');
    expect(compact).toContain('data-option-button-tone="accent"');
    expect(compact).toContain('[aria-current="page"]');

    const readingHtml = render(
      h("div", null, [
        h(
          Callout,
          { tone: "danger" },
          h(CalloutTitle, null, "Notice"),
          h(CalloutBody, null, h("pre", null, "code")),
        ),
        h(
          Tooltip,
          { defaultOpen: true },
          h(TooltipTrigger, null, "?"),
          h(TooltipContent, null, "Hint"),
        ),
        h(
          Menu,
          null,
          h(MenuTrigger, null, "Actions"),
          h(MenuContent, null, h(MenuItem, null, "Rename")),
        ),
        h(
          Tabs,
          { defaultValue: "a", orientation: "vertical" },
          h(TabsList, null, h(TabsTab, { value: "a" }, "A"), h(TabsTab, { value: "b" }, "B")),
          h(TabsPanel, { value: "a" }, "Panel"),
        ),
        h(Sources, { variant: "list", items: [{ url: "https://example.test", title: "Example" }] }),
        h(Sources, {
          variant: "disclosure",
          items: [{ url: "https://example.test", title: "Example" }],
        }),
      ]),
    );
    const readingDom = inDom(readingHtml);
    for (const selector of [
      '[data-slot="callout"][data-option-callout-tone="danger"]',
      '[data-slot="callout"][data-option-callout-tone="danger"] pre',
      '[data-slot="tooltip-content"]',
      '[data-slot="menu-item"]',
      '[data-slot="tabs-list"][data-orientation="vertical"] > [data-slot="tabs-tab"]',
      '[data-slot="sources"] [data-slot="sources-link"]',
    ])
      expect(readingDom.document.querySelector(selector), selector).not.toBeNull();
    readingDom.close();
    expect(compact).toContain('data-option-callout-tone="danger"');
    expect(compact).toContain(":is(pre,:not(pre)>code)");

    const commandHtml = render(
      h(
        Command,
        {
          open: true,
          items: [{ id: "one", label: "One" }],
          onOpenChange: () => {},
          onRun: () => {},
        },
        h(CommandContent, { keepMounted: true }),
      ),
    );
    const commandDom = inDom(commandHtml);
    expect(
      commandDom.document.querySelector('[data-slot="command-item"][aria-selected="true"]'),
    ).not.toBeNull();
    commandDom.close();
    expect(compact).toContain('[data-slot="command-item"],[data-meowcss-part~="command-item"]');
    expect(compact).toContain('aria-selected="true"');

    expect(compact).toContain(
      ':hover:not(:disabled,[aria-disabled="true"],[aria-selected="true"]){box-shadow:none;}',
    );
    expect(compact).toContain(
      ".pele-slice-labels[fill]{fill:var(--ui-ink-primary);paint-order:stroke;stroke:var(--ui-surface-raised);stroke-width:3px;}",
    );
    expect(render(h(MermaidDiagram, { source: 'pie\n  "A": 1' }))).toContain(
      'data-slot="mermaid-diagram"',
    );
  });

  test("selected calendar days keep a high-contrast inset focus ring in light and dark schemes", () => {
    for (const scheme of [0, 1] as const) {
      expect(
        contrast(
          rgb(baseUiTokenValues.action.onPrimary[scheme]),
          rgb(baseUiTokenValues.action.primary[scheme]),
        ),
        `scheme ${scheme}`,
      ).toBeGreaterThanOrEqual(10);
      expect(
        contrast(
          rgb(baseUiTokenValues.action.primary[scheme]),
          rgb(baseUiTokenValues.surface.canvas[scheme]),
        ),
        `border separation scheme ${scheme}`,
      ).toBeGreaterThanOrEqual(10);
    }
    expect(compact).toContain(
      ':where([data-slot="calendar-day"],[data-meowcss-part~="calendar-day"]):where(:scope,*)[data-selected]:not([data-disabled]):focus-visible{outline:2pxsolidvar(--ui-action-on-primary);outline-offset:-3px;}',
    );
  });

  test("slider thumb wireframe override excludes invalid and disabled sliders", () => {
    expect(compact).toContain(':not([aria-invalid="true"],[data-invalid],[data-disabled])');
    expect(compact).toContain(':not(:has(:where([data-slot="slider-control"],');
    expect(compact).toContain(':is([aria-invalid="true"],[data-invalid],:disabled)))');

    const sliderSelectorMatch = decoration.match(
      /:where\(\s*(:where\(\[data-slot="slider"\][\s\S]*?\[data-slot="slider-thumb"\][\s\S]*?)\)\s*\{/,
    );
    expect(sliderSelectorMatch, "slider thumb decoration selector").not.toBeNull();
    const matchSelector = sliderSelectorMatch![1]!
      .replaceAll(":where(:scope,*)", "")
      .replaceAll(":scope", "*")
      .replace(/\s+/g, " ")
      .replace(/\(\s+/g, "(")
      .replace(/\s+\)/g, ")")
      .trim();

    const dom = inDom(
      render(
        h("div", null, [
          h(
            "div",
            { id: "enabled" },
            h(
              Slider,
              { defaultValue: 30, "aria-label": "Enabled" },
              h(SliderControl, null),
              h(SliderTrack, null),
              h(SliderThumb, null),
              h(SliderValue, null),
            ),
          ),
          h(
            "div",
            { id: "disabled" },
            h(
              Slider,
              { disabled: true, defaultValue: 30, "aria-label": "Disabled" },
              h(SliderControl, null),
              h(SliderTrack, null),
              h(SliderThumb, null),
              h(SliderValue, null),
            ),
          ),
          h(
            "div",
            { id: "aria-invalid-control" },
            h(
              Slider,
              { defaultValue: 30, "aria-label": "Invalid control", "aria-invalid": true },
              h(SliderControl, null),
              h(SliderTrack, null),
              h(SliderThumb, null),
              h(SliderValue, null),
            ),
          ),
          h(
            "div",
            { id: "root-data-invalid" },
            h(
              Slider,
              { defaultValue: 30, "aria-label": "Root data-invalid" },
              h(SliderControl, null),
              h(SliderTrack, null),
              h(SliderThumb, null),
              h(SliderValue, null),
            ),
          ),
          h(
            "div",
            { id: "root-aria-invalid" },
            h(
              Slider,
              { defaultValue: 30, "aria-label": "Root aria-invalid" },
              h(SliderControl, null),
              h(SliderTrack, null),
              h(SliderThumb, null),
              h(SliderValue, null),
            ),
          ),
        ]),
      ),
    );
    dom.document
      .querySelector('#root-data-invalid [data-slot="slider"]')!
      .setAttribute("data-invalid", "");
    dom.document
      .querySelector('#root-aria-invalid [data-slot="slider"]')!
      .setAttribute("aria-invalid", "true");
    const thumbFor = (id: string) =>
      dom.document.querySelector(`#${id} [data-slot="slider-thumb"]`)!;
    expect(thumbFor("enabled").matches(matchSelector)).toBe(true);
    expect(thumbFor("disabled").matches(matchSelector)).toBe(false);
    expect(thumbFor("aria-invalid-control").matches(matchSelector)).toBe(false);
    expect(thumbFor("root-data-invalid").matches(matchSelector)).toBe(false);
    expect(thumbFor("root-aria-invalid").matches(matchSelector)).toBe(false);
    dom.close();
  });

  test("drawer content is excluded from the 4-sided dialog border rule", () => {
    const borderRuleMatch = decoration.match(/:is\(([\s\S]*?)\)\s*\{\s*border:\s*1px solid/);
    expect(borderRuleMatch, "4-sided overlay border rule").not.toBeNull();
    const matchSelector = borderRuleMatch![0]
      .replace(/\s*\{\s*border:\s*1px solid$/, "")
      .replaceAll(":where(:scope,*)", "")
      .replace(/\s+/g, " ")
      .replace(/\(\s+/g, "(")
      .replace(/\s+\)/g, ")")
      .trim();

    const dom = inDom(
      render(
        h("div", null, [
          h(Dialog, { defaultOpen: true }, h(DialogContent, null, "Dialog")),
          h(Drawer, { defaultOpen: true }, h(DrawerContent, null, "Drawer")),
        ]),
      ),
    );
    const dialogEl = dom.document.querySelector('[data-slot="dialog-content"]')!;
    const drawerEl = dom.document.querySelector('[data-slot="drawer-content"]')!;
    expect(drawerEl.getAttribute("data-meowcss-part")).toContain("dialog-content");
    expect(dialogEl.matches(matchSelector)).toBe(true);
    expect(drawerEl.matches(matchSelector)).toBe(false);
    dom.close();
  });

  test("token-input wireframe rules draw one inset hairline and edge readonly controls", () => {
    expect(compact).toContain(
      ':where(:where([data-slot="token-input-token"],[data-meowcss-part~="token-input-token"]):where(:scope,*):not([data-invalid])){box-shadow:inset000var(--ui-line-width)var(--ui-line-control);}',
    );
    expect(compact).not.toContain('token-input-token"]):where(:scope,*){border:1px');
    expect(compact).toContain(
      ':has(:where([data-slot="token-input-input"],[data-meowcss-part~="token-input-input"]):where(:scope,*)[readonly]:not(:focus-visible,[aria-invalid="true"],:disabled)){border-color:var(--ui-line-edge);}',
    );
  });

  test("grouped toast color and tabs hover rules preserve selector specificities", () => {
    expect(compact).not.toContain(
      ':where([data-slot="toast-close"],[data-meowcss-part~="toast-close"]):where(:scope,*):hover:not(:disabled),:where([data-slot="callout"],[data-meowcss-part~="callout"]):where(:scope,*):is(pre,:not(pre)>code)){color:var(--ui-ink-primary);}',
    );
    expect(compact).toContain(
      '}:where([data-slot="toast"],[data-meowcss-part~="toast"]):where(:scope,*),:where([data-slot="toast-action"],[data-meowcss-part~="toast-action"]):where(:scope,*),:where([data-slot="toast-close"],[data-meowcss-part~="toast-close"]):where(:scope,*):hover:not(:disabled),:where([data-slot="callout"],[data-meowcss-part~="callout"]):where(:scope,*):is(pre,:not(pre)>code){color:var(--ui-ink-primary);}',
    );
    expect(compact).not.toContain(
      ':is(:where([data-slot="tabs-tab"],[data-meowcss-part~="tabs-tab"]):where(:scope,*),',
    );
    expect(compact).toContain(
      '@media(hover:hover){:where([data-slot="tabs-tab"],[data-meowcss-part~="tabs-tab"]):where(:scope,*):hover:not(:disabled,[aria-disabled="true"],[aria-selected="true"]),',
    );
  });

  test("sources link underline rule targets anchor elements and not plain spans", () => {
    expect(compact).toContain(
      'a:is([data-slot="sources-link"],[data-meowcss-part~="sources-link"]){text-decoration:underline;',
    );
    expect(compact).toContain(
      'a:is([data-slot="sources-link"],[data-meowcss-part~="sources-link"]):is(:hover,:focus-visible){text-decoration:underline',
    );
    const dom = inDom(
      render(
        h(Sources, {
          variant: "list",
          items: [
            { url: "https://example.test", title: "Link" },
            { url: "urn:example:1", title: "Plain" },
          ],
        }),
      ),
    );
    const selector =
      '[data-slot="sources"] a:is([data-slot="sources-link"], [data-meowcss-part~="sources-link"])';
    const matched = dom.document.querySelectorAll(selector);
    expect(matched.length).toBe(1);
    expect(matched[0]!.tagName).toBe("A");
    expect(dom.document.querySelector('span[data-slot="sources-link"]')).not.toBeNull();
    dom.close();
  });
});
