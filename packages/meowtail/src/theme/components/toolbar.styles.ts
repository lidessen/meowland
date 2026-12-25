import type { Button } from "../../components/button";
import { buttonOptions } from "../../components/button.options";
import type { Menu } from "../../components/menu";
import type { Popover } from "../../components/popover";
import type { Toggle } from "../../components/toggle";
import type { Toolbar } from "../../components/toolbar";
import type { Tooltip } from "../../components/tooltip";
import { css, parts } from "meowcss/meowjsx";
import { selectorForPart } from "../selectors";
import { uiTokens } from "../tokens";

const buttonPartRefs = parts<typeof Button>("button");
const menuPartRefs = parts<typeof Menu>("menu");
const popoverPartRefs = parts<typeof Popover>("popover");
const togglePartRefs = parts<typeof Toggle>("toggle");
const toolbarPartRefs = parts<typeof Toolbar>("toolbar");
const tooltipPartRefs = parts<typeof Tooltip>("tooltip");

const button = selectorForPart(buttonPartRefs.root);
const toggle = selectorForPart(togglePartRefs.root);
const toolbarRoot = selectorForPart(toolbarPartRefs.root);
const toolbarGroup = selectorForPart(toolbarPartRefs.group);
const toolbarItem = selectorForPart(toolbarPartRefs.item);
const popoverRoot = selectorForPart(popoverPartRefs.root);
const menuRoot = selectorForPart(menuPartRefs.root);
const tooltipRoot = selectorForPart(tooltipPartRefs.root);

const toolbarScopes = [toolbarRoot, toolbarGroup];
const toolbarTriggerOwners = [popoverRoot, menuRoot, tooltipRoot];
const toolbarButtons = [button];
const toolbarToggles = [`${toggle}[aria-pressed]`];
const toolbarControls = [...toolbarButtons, ...toolbarToggles];

function toolbarFocusSelectors(controls: readonly string[], suffix = "", prefix = ""): string {
  const wrap = (selector: string) => `${prefix}${selector}${suffix}`;
  return [
    ...toolbarScopes.flatMap((scope) => controls.map((control) => wrap(`${scope} > ${control}`))),
    ...toolbarScopes.flatMap((scope) =>
      toolbarTriggerOwners.flatMap((owner) =>
        controls.map((control) => wrap(`${scope} > ${owner} > ${control}`)),
      ),
    ),
    ...controls.map((control) => wrap(`${toolbarRoot} ${toolbarItem}${control}`)),
  ].join(",\n  ");
}

export const toolbarStyles = css`
  ${toolbarPartRefs.root} {
    display: flex;
    flex-wrap: wrap;
    min-width: 0;
    align-items: center;
    gap: ${uiTokens.space.group};
  }

  :where(${toolbarPartRefs.root}[aria-orientation="vertical"]) {
    flex-direction: column;
    align-items: stretch;
  }

  :where(${toolbarPartRefs.root} > ${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"]) {
    flex: 0 0 auto;
  }

  ${toolbarPartRefs.group} {
    display: inline-flex;
    align-items: center;
    flex-wrap: wrap;
    gap: ${uiTokens.space.group};
  }
  ${toolbarPartRefs.separator} {
    flex: 0 0 auto;
    align-self: stretch;
    width: 1px;
    min-height: 20px;
    background: ${uiTokens.line.edge};
  }
  ${toolbarPartRefs.separator}[aria-orientation="horizontal"] {
    width: auto;
    height: 1px;
    min-height: 0;
  }
  /* Fine focus edge for toolbar buttons, toggle buttons, and icon buttons only.
     The outer halo renders on ::after so button and toggle box-shadows remain untouched. */
  ${toolbarFocusSelectors(toolbarControls, ":focus-visible")} {
    --toolbar-focus-color: color-mix(
      in oklab,
      ${uiTokens.ink.primary} 62%,
      ${uiTokens.state.focus} 38%
    );
    --toolbar-focus-edge: color-mix(in oklab, var(--toolbar-focus-color) 86%, transparent);
    --toolbar-focus-halo: color-mix(in oklab, ${uiTokens.state.focus} 16%, transparent);
    --toolbar-focus-border: 0px;
    position: relative;
    outline: 1px solid var(--toolbar-focus-edge);
    outline-offset: -1px;
  }
  ${toolbarFocusSelectors(toolbarButtons, `[${buttonOptions.attribute("variant")}="solid"]:focus-visible`)} {
    /* Every solid button variant sets color to its on-fill token (onPrimary / onDanger). */
    --toolbar-focus-color: color-mix(in oklab, currentColor 62%, ${uiTokens.state.focus} 38%);
    --toolbar-focus-border: ${uiTokens.button.filledStroke};
  }
  ${toolbarFocusSelectors(toolbarButtons, `[${buttonOptions.attribute("variant")}="outline"]:focus-visible`)} {
    --toolbar-focus-border: ${uiTokens.button.outlineStroke};
  }
  ${toolbarFocusSelectors(toolbarToggles, ":focus-visible")} {
    --toolbar-focus-border: 1px;
  }
  ${toolbarFocusSelectors(toolbarControls, ":focus-visible::after")} {
    content: "";
    position: absolute;
    inset: calc(-1 * var(--toolbar-focus-border));
    border-radius: inherit;
    box-shadow: 0 0 0 2px var(--toolbar-focus-halo);
    pointer-events: none;
  }
  ${toolbarFocusSelectors(toolbarControls, ":focus-visible::after", ':where([data-meowtail-focus-modality="pointer"]) ')} {
    content: none;
  }
  @media (prefers-contrast: more) {
    ${toolbarFocusSelectors(toolbarControls, ":focus-visible")} {
      outline-width: 2px;
      outline-offset: -2px;
    }
    ${toolbarFocusSelectors(toolbarControls, ":focus-visible::after")} {
      content: none;
    }
  }
  @media (forced-colors: active) {
    ${toolbarFocusSelectors(toolbarControls, ":focus-visible")} {
      outline: 2px solid Highlight;
      outline-offset: 1px;
    }
    ${toolbarFocusSelectors(toolbarControls, ":focus-visible::after")} {
      content: none;
    }
  }
  @media (pointer: coarse) {
    ${toolbarPartRefs.root}[data-slot] button {
      min-width: 44px;
      min-height: 44px;
    }
  }
`;
