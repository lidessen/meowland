import { describe, expect, test } from "bun:test";
import { Window } from "happy-dom";
import { auditCSS } from "meowcss";
import { createRuntime, h } from "meowjsx";
import { renderToHtmlWithRuntime } from "meowjsx/web";
import {
  Button,
  createMeowtail,
  Dialog,
  DialogContent,
  Input,
  Link,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Select,
  SelectContent,
  SelectList,
  SelectTrigger,
  SelectValue,
  Toggle,
  Toolbar,
  ToolbarGroup,
  ToolbarItem,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "../../../src/index";
import { buttonStyles } from "../../../src/theme/components/button.styles";
import { toggleStyles } from "../../../src/theme/components/toggle.styles";
import { toolbarStyles } from "../../../src/theme/components/toolbar.styles";
import {
  defineMeowtailTheme,
  standardAuditRules,
  standardUiTokenValues,
  uiTokens,
} from "../../../src/theme";

const compact = (text: string) => text.replace(/\s+/g, " ").trim();

function extractFocusTargetSelector(cssText: string): string {
  const withoutComments = cssText.replace(/\/\*[\s\S]*?\*\//g, "");
  const match = withoutComments.match(/([^{}]+)\{[^}]*--toolbar-focus-color:/);
  expect(match).not.toBeNull();
  return match![1]!.replaceAll(":focus-visible", "").trim();
}

describe("toolbar fine focus edge", () => {
  const toolbarCss = compact(toolbarStyles.text);
  const fullThemeCss = defineMeowtailTheme().cssText;

  test("defines the oklab fine inner edge and outer halo using ui tokens", () => {
    expect(toolbarCss).toContain(
      `--toolbar-focus-color: color-mix( in oklab, ${uiTokens.ink.primary} 62%, ${uiTokens.state.focus} 38% );`,
    );
    expect(toolbarCss).toContain(
      "--toolbar-focus-edge: color-mix(in oklab, var(--toolbar-focus-color) 86%, transparent);",
    );
    expect(toolbarCss).toContain(
      `--toolbar-focus-halo: color-mix(in oklab, ${uiTokens.state.focus} 16%, transparent);`,
    );
    expect(toolbarCss).toContain("outline: 1px solid var(--toolbar-focus-edge);");
    expect(toolbarCss).toContain("outline-offset: -1px;");
    expect(toolbarCss).toContain("inset: calc(-1 * var(--toolbar-focus-border));");
    expect(toolbarCss).toContain("border-radius: inherit;");
    expect(toolbarCss).toContain("box-shadow: 0 0 0 2px var(--toolbar-focus-halo);");
    expect(toolbarCss).toContain("pointer-events: none;");
  });

  test("preserves existing button and toggle box-shadows and tracks border widths", () => {
    const focusRuleMatch = toolbarCss.match(
      /:focus-visible\s*\{([^}]*--toolbar-focus-color:[^}]*)\}/,
    );
    expect(focusRuleMatch).not.toBeNull();
    expect(focusRuleMatch![1]).not.toContain("box-shadow");

    expect(standardUiTokenValues.button.filledStroke).toBe("0px");
    expect(toolbarCss).toContain(
      `--toolbar-focus-color: color-mix(in oklab, currentColor 62%, ${uiTokens.state.focus} 38%);`,
    );
    expect(toolbarCss).toContain(`--toolbar-focus-border: ${uiTokens.button.filledStroke};`);
    expect(toolbarCss).toContain(`--toolbar-focus-border: ${uiTokens.button.outlineStroke};`);
    expect(toolbarCss).toContain("--toolbar-focus-border: 1px;");
  });

  test("uses on-fill color for solid toolbar buttons while keeping toggle fills untouched", () => {
    const solidRuleMatch = toolbarCss.match(
      /\[data-option-button-variant="solid"\]:focus-visible\s*\{([^}]*)\}/,
    );
    expect(solidRuleMatch).not.toBeNull();
    expect(solidRuleMatch![1]).toContain(
      `--toolbar-focus-color: color-mix(in oklab, currentColor 62%, ${uiTokens.state.focus} 38%);`,
    );
    expect(buttonStyles.text).toMatch(
      /variant="solid"[\s\S]*?color:\s*var\(--ui-action-on-primary\)/,
    );
    expect(buttonStyles.text).toMatch(
      /variant="solid"[\s\S]*?tone="danger"[\s\S]*?color:\s*var\(--ui-action-on-danger\)/,
    );
    // Toggle pressed state stays a soft tinted surface with accent ink rather than a dark solid fill.
    expect(toggleStyles.text).toMatch(
      /\[data-pressed\]\s*\{[^}]*background:\s*var\(--ui-accent-selected\)/,
    );
  });

  test("handles pointer focus modality, high contrast, and forced colors", () => {
    expect(toolbarCss).toMatch(
      /:where\(\[data-meowtail-focus-modality="pointer"\]\)[^{]+::after\s*\{\s*content:\s*none;\s*\}/,
    );
    expect(toolbarCss).toMatch(
      /@media \(prefers-contrast: more\)\s*\{[^{]+\{\s*outline-width:\s*2px;\s*outline-offset:\s*-2px;\s*\}[^{]+::after\s*\{\s*content:\s*none;\s*\}\s*\}/,
    );
    expect(toolbarCss).toMatch(
      /@media \(forced-colors: active\)\s*\{[^{]+\{\s*outline:\s*2px solid Highlight;\s*outline-offset:\s*1px;\s*\}[^{]+::after\s*\{\s*content:\s*none;\s*\}\s*\}/,
    );
  });

  test("stays scoped to toolbarStyles, overrides base focus rings in cascade order, and passes theme audit rules", () => {
    expect(toolbarStyles.text).not.toContain("[object Object]");
    expect(fullThemeCss).not.toContain("[object Object]");
    expect(buttonStyles.text).not.toContain("--toolbar-focus-color");
    expect(buttonStyles.text).not.toContain("oklab");
    expect(toggleStyles.text).not.toContain("--toolbar-focus-color");
    expect(toggleStyles.text).not.toContain("oklab");

    const baseFocusIdx = fullThemeCss.indexOf('[data-meowcss-theme="meowtail"] :focus-visible');
    const toggleFocusIdx = fullThemeCss.indexOf(
      ':where([data-slot="toggle"],[data-meowcss-part~="toggle"]):where(:scope,*)[aria-pressed]:focus-visible',
    );
    const buttonFocusIdx = fullThemeCss.indexOf(
      ':where(:where([data-slot="button"],[data-meowcss-part~="button"]):where(:scope,*)):focus-visible',
    );
    const toolbarFocusIdx = fullThemeCss.indexOf("--toolbar-focus-color:");
    expect(baseFocusIdx).toBeGreaterThan(-1);
    expect(toggleFocusIdx).toBeGreaterThan(baseFocusIdx);
    expect(buttonFocusIdx).toBeGreaterThan(baseFocusIdx);
    expect(toolbarFocusIdx).toBeGreaterThan(buttonFocusIdx);
    expect(toolbarFocusIdx).toBeGreaterThan(toggleFocusIdx);
    expect(fullThemeCss.slice(toolbarFocusIdx)).toContain(
      "outline: 1px solid var(--toolbar-focus-edge);",
    );

    expect(auditCSS(toolbarStyles, standardAuditRules)).toEqual([]);
    expect(auditCSS(fullThemeCss, standardAuditRules)).toEqual([]);
  });

  test("targets only Meowtail Toolbar buttons, toggle buttons, and icon buttons", () => {
    const runtime = createRuntime({ plugins: [createMeowtail()] });
    const html = renderToHtmlWithRuntime(
      runtime,
      h("div", null, [
        h(
          Toolbar,
          { "aria-label": "Main" },
          h(Button, { id: "tb-button", size: "small" }, "Save"),
          h(Button, { id: "tb-icon", variant: "quiet", size: "icon-small", "aria-label": "Zoom" }),
          h(Toggle, { id: "tb-toggle", defaultPressed: true }, "Bold"),
          h(Toggle, { id: "tb-toggle-static" }, "Badge"),
          h(ToolbarItem, { id: "tb-item", variant: "outline" }, "Edit"),
          h(ToolbarGroup, { "aria-label": "Group" }, h(Button, { id: "tb-group-button" }, "Run")),
          h(
            Popover,
            { id: "tb-pop" },
            h(PopoverTrigger, {
              render: (props) =>
                h(Button, {
                  ...props,
                  id: "tb-pop-trigger",
                  size: "icon",
                  "aria-label": "Options",
                }),
            }),
            h(PopoverContent, null, h(Button, { id: "tb-pop-inner" }, "Inside popover")),
          ),
          h(
            Menu,
            { id: "tb-menu" },
            h(MenuTrigger, {
              render: (props) => h(Button, { ...props, id: "tb-menu-trigger" }, "More"),
            }),
            h(MenuContent, null, h(MenuItem, { id: "tb-menu-item" }, "Rename")),
          ),
          h(
            Tooltip,
            { id: "tb-tip" },
            h(TooltipTrigger, {
              render: (props) =>
                h(Button, {
                  ...props,
                  id: "tb-tip-trigger",
                  size: "icon-small",
                  "aria-label": "Hint",
                }),
            }),
            h(TooltipContent, null, "Hint"),
          ),
          h(
            Select,
            { id: "tb-select", items: [{ value: "a", label: "A" }] },
            h(SelectTrigger, { id: "tb-select-trigger" }, h(SelectValue, null)),
            h(SelectContent, null, h(SelectList, null)),
          ),
          h(Input, { id: "tb-input", "aria-label": "Filter" }),
          h(Link, { id: "tb-link", href: "#help" }, "Help"),
        ),
        h(
          Dialog,
          { id: "dlg", open: true },
          h(
            DialogContent,
            null,
            h(
              Toolbar,
              { "aria-label": "Dialog tools" },
              h(Button, { id: "dlg-tb-button" }, "Apply"),
            ),
          ),
        ),
        h(Button, { id: "outside-button" }, "Outside"),
        h(Toggle, { id: "outside-toggle", defaultPressed: false }, "Outside toggle"),
      ]),
    );

    const win = new Window();
    win.document.body.innerHTML = html;
    const selector = extractFocusTargetSelector(toolbarStyles.text);
    const matchedIds = Array.from(win.document.querySelectorAll(selector), (el) => el.id).sort();

    expect(matchedIds).toEqual(
      [
        "dlg-tb-button",
        "tb-button",
        "tb-group-button",
        "tb-icon",
        "tb-item",
        "tb-menu-trigger",
        "tb-pop-trigger",
        "tb-tip-trigger",
        "tb-toggle",
      ].sort(),
    );
  });
});
