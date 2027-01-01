import { defineTokens } from "meowcss";
import { css, parts } from "meowcss/meowjsx";
import { baseCode, baseChart } from "../theme/shared/base-content";
import type { MeowtailPreset } from "../theme/preset";
import {
  definePresetUiTokens,
  patchUiTokenValues,
  setPresetDecorationStyles,
  standardUiTokenValues as standard,
} from "../theme/tokens";

import type { Button } from "../components/button";
import type { Calendar } from "../components/calendar";
import type { Callout } from "../components/callout";
import type { Command } from "../components/command";
import type { Dialog } from "../components/dialog";
import type { Drawer } from "../components/drawer";
import type { HoverCard } from "../components/hover-card";
import type { Menu } from "../components/menu";
import type { MermaidDiagram } from "../components/mermaid-diagram";
import type { Pagination } from "../components/pagination";
import type { Popover } from "../components/popover";
import type { Slider } from "../components/slider";
import type { Sources } from "../components/sources";
import type { Switch } from "../components/switch";
import type { Tabs } from "../components/tabs";
import type { Toast } from "../components/toast";
import type { Toggle } from "../components/toggle";
import type { TokenInput } from "../components/token-input";
import type { Tooltip } from "../components/tooltip";
import type { ConversationLatest } from "../chat/conversation";
import type { PromptInput } from "../chat/prompt-input";

const ink = standard.ink.primary;
const muted = standard.ink.secondary;
const tint = standard.state.active;
const canvas = ["#ffffff", "#141414"] as const;
const fill = ["#f5f5f5", "#262626"] as const;
const edge = ["#e5e5e5", "#2e2e2e"] as const;
const controlLine = ["#8e8e8e", "#6e6e6e"] as const;
const highContrast = ["#000000", "#ffffff"] as const;
const danger = ["#c81e1e", "#f87171"] as const;
const dangerSoft = ["rgb(200 30 30 / 6%)", "rgb(248 113 113 / 12%)"] as const;
const floatShadow = [
  "0 1px 2px rgb(0 0 0 / 6%), 0 8px 24px -8px rgb(0 0 0 / 16%)",
  "0 1px 2px rgb(0 0 0 / 40%), 0 8px 24px -8px rgb(0 0 0 / 64%)",
] as const;

/** Architectural wireframe controls: pure neutral contrast, sharp edges, restrained red for danger. */
export const baseUiTokenValues = /* @__PURE__ */ patchUiTokenValues(standard, {
  surface: { canvas, reading: canvas, fill },
  canvas: { selection: standard.action.soft },
  marker: { blue: tint, ochre: fill, coral: controlLine },
  inverse: { action: "#ffffff" },
  terminal: { reference: muted },
  line: { control: controlLine, controlHover: highContrast, edge, divider: edge },
  state: { focus: highContrast, focusRing: standard.line.controlHover },
  action: { danger },
  accent: {
    base: ink,
    soft: standard.action.soft,
    selected: ["#dddddd", "#303030"],
    ink,
    line: controlLine,
    halo: tint,
  },
  status: {
    info: ink,
    success: muted,
    warning: muted,
    danger,
    infoSoft: tint,
    successSoft: tint,
    warningSoft: tint,
    dangerSoft,
  },
  radius: { xs: "0px", sm: "0px", md: "0px", lg: "0px", xl: "0px", xxl: "0px", full: "0px" },
  shadow: {
    raised: "none",
    field: "none",
    action: "none",
    filled: "none",
    thumb: ["inset 0 0 0 1px #8e8e8e", "inset 0 0 0 1px #6e6e6e"],
    pressed: "none",
    sheet: floatShadow,
    knob: "none",
    dock: "none",
    float: floatShadow,
  },
});

const button = parts<typeof Button>("button");
const calendar = parts<typeof Calendar>("calendar");
const callout = parts<typeof Callout>("callout");
const command = parts<typeof Command>("command");
const dialog = parts<typeof Dialog>("dialog");
const drawer = parts<typeof Drawer>("drawer");
const hoverCard = parts<typeof HoverCard>("hover-card");
const menu = parts<typeof Menu>("menu");
const mermaid = parts<typeof MermaidDiagram>("mermaid-diagram");
const pagination = parts<typeof Pagination>("pagination");
const popover = parts<typeof Popover>("popover");
const slider = parts<typeof Slider>("slider");
const sources = parts<typeof Sources>("sources");
const switchPart = parts<typeof Switch>("switch");
const tabs = parts<typeof Tabs>("tabs");
const toast = parts<typeof Toast>("toast");
const toggle = parts<typeof Toggle>("toggle");
const tokenInput = parts<typeof TokenInput>("token-input");
const tooltip = parts<typeof Tooltip>("tooltip");
const promptInput = parts<typeof PromptInput>("prompt-input");
const latest = parts<typeof ConversationLatest>("conversation-latest").root;

function createBaseTokens() {
  const ui = definePresetUiTokens(baseUiTokenValues);
  // Keep mobile surfaces, floating overlays, and optional chat controls on the sharp wireframe scale.
  setPresetDecorationStyles(
    ui,
    css`
      :where([data-meowcss-theme="meowtail"], :scope[data-meowcss-theme="meowtail"]) {
        --ui-radius-dialog: 0px;
        --ui-radius-panel: 0px;
        --chat-bubble-radius: 0px;
        --chat-composer-radius: 0px;
      }
      :is(
      ${dialog.content}:not(${drawer.content}),
      ${command.content},
      ${popover.content},
      ${promptInput.suggestions},
      ${latest}
      ) {
        border: 1px solid var(--ui-line-edge);
      }
      :where(${hoverCard.root}[data-option-hover-card-variant="preview"]) > ${hoverCard.content} {
        border: 1px solid var(--ui-line-edge);
      }
      ${drawer.content} {
        border-inline-end: 1px solid var(--ui-line-edge);
      }
      ${toast.root} {
        background: var(--ui-surface-overlay);
        color: var(--ui-ink-primary);
        border: 1px solid var(--ui-line-edge);
      }
      ${toast.action} {
        color: var(--ui-ink-primary);
        font-weight: var(--ui-type-weight-medium);
        text-decoration: underline;
        text-underline-offset: 2px;
      }
      ${toast.close} {
        color: var(--ui-ink-secondary);
      }
      :is(${toast.action}, ${toast.close}):hover:not(:disabled) {
        color: var(--ui-ink-primary);
      }
      :is(${toast.root}, ${toast.action}, ${toast.close}):focus-visible {
        outline: 2px solid var(--ui-state-focus);
        outline-offset: 2px;
      }
      :where(
      ${button.root}:where([data-option-button-variant="outline"]):not(
      [data-option-button-tone="accent"],
      [data-option-button-tone="danger"]
      )
      ) {
        border-color: var(--ui-line-control);
      }
      :where(
      ${slider.root}:not([aria-invalid="true"], [data-invalid], [data-disabled]):not(
      :has(${slider.control}:is([aria-invalid="true"], [data-invalid], :disabled))
      )
      ${slider.thumb}
      ) {
        border-color: var(--ui-ink-primary);
        background: var(--ui-surface-canvas);
      }
      :where(${switchPart.track}:not([data-checked]) ${switchPart.thumb}) {
        border: 1px solid var(--ui-line-control);
      }
      ${toggle.root}[data-pressed] {
        border-color: var(--ui-ink-primary);
      }
      ${calendar.day}[data-selected]:not([data-disabled]) {
        background: var(--ui-action-primary);
        border-color: var(--ui-action-primary);
        color: var(--ui-action-on-primary);
      }
      ${calendar.day}[data-selected]:not([data-disabled]):focus-visible {
        outline: 2px solid var(--ui-action-on-primary);
        outline-offset: -3px;
      }
      :where(${tokenInput.token}:not([data-invalid])) {
        box-shadow: inset 0 0 0 var(--ui-line-width) var(--ui-line-control);
      }
      ${tokenInput.control}:has(${tokenInput.input}[readonly]:not(:focus-visible, [aria-invalid="true"], :disabled)) {
        border-color: var(--ui-line-edge);
      }
      :where(${pagination.page}[aria-current="page"]) {
        border: 1px solid var(--ui-line-control);
      }
      ${callout.root} {
        border: 1px solid var(--ui-line-edge);
      }
      ${callout.root}[data-option-callout-tone="danger"] {
        border-color: color-mix(in srgb, var(--ui-status-danger) 35%, transparent);
      }
      ${callout.root} :is(pre, :not(pre) > code) {
        background: var(--ui-surface-raised);
        color: var(--ui-ink-primary);
      }
      ${tooltip.content} {
        background: var(--ui-action-primary);
        color: var(--ui-action-on-primary);
      }
      @media (hover: hover) {
        ${tabs.tab}:hover:not(:disabled, [aria-disabled="true"], [aria-selected="true"]) {
          box-shadow: none;
        }
        ${tabs.list}[data-orientation="vertical"]
        > ${tabs.tab}:hover:not(:disabled, [aria-disabled="true"], [aria-selected="true"]) {
          box-shadow: none;
        }
        ${tabs.list}[data-orientation="vertical"]:dir(rtl)
        > ${tabs.tab}:hover:not(:disabled, [aria-disabled="true"], [aria-selected="true"]) {
          box-shadow: none;
        }
      }
      :where(${menu.item}:focus-visible:not(:disabled, [aria-disabled="true"])) {
        box-shadow: inset 0 0 0 1px var(--ui-ink-primary);
      }
      :where(${command.item}[aria-selected="true"]) {
        box-shadow: inset 0 0 0 1px var(--ui-ink-primary);
      }
      ${sources.root}
      a:is([data-slot="sources-link"], [data-meowcss-part~="sources-link"]) {
        text-decoration: underline;
        text-decoration-thickness: 1px;
        text-underline-offset: 3px;
      }
      ${sources.root}
      a:is([data-slot="sources-link"], [data-meowcss-part~="sources-link"]):is(
          :hover,
          :focus-visible
        ) {
        text-decoration: underline dotted;
        text-underline-offset: 3px;
      }
      ${mermaid.canvas} .pele-slice-labels[fill] {
        fill: var(--ui-ink-primary);
        paint-order: stroke;
        stroke: var(--ui-surface-raised);
        stroke-width: 3px;
      }
    `,
  );
  return ui;
}
export const baseUiTokens = /* @__PURE__ */ createBaseTokens();
export const basePreset: MeowtailPreset = {
  ui: baseUiTokens,
  contentTokens: [
    /* @__PURE__ */ defineTokens("code-highlight", baseCode),
    /* @__PURE__ */ defineTokens("chart", baseChart),
  ],
  defaults: { scheme: "auto", density: "compact" },
};
export type { MeowtailPreset };
