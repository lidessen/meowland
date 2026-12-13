import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { selectorForPart } from "../selectors";
import { ui } from "../utilities";

import type { Item } from "../../components/item";
import type { ItemGroup } from "../../components/item-group";
import { itemGroupOptions } from "../../components/item-group.options";
import { itemOptions } from "../../components/item.options";
const itemGroupPartRefs = parts<typeof ItemGroup>("item-group");
const itemPartRefs = parts<typeof Item>("item");
const group = itemGroupPartRefs.root;
const variant = itemGroupOptions.attribute("variant");
const plain = `:not([data-open], [aria-expanded="true"], [${itemOptions.attribute("tone")}="accent"], [${itemOptions.attribute("variant")}="outline"])`;
const selected = `${selectorForPart(itemPartRefs.root)}${plain}[data-selected]:not([hidden], [data-current], :disabled, [aria-disabled="true"])`;

export const itemGroupStyles = css`
  ${group} {
    display: grid;
    overflow: hidden;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.card};
    background: ${uiTokens.surface.raised};
    box-shadow: ${uiTokens.shadow.raised};
  }
  ${group}:is([data-host-edge="shared"], [data-host-edge="bleed-inline"]) {
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }
  ${group}[data-host-edge="bleed-inline"] {
    margin-inline: calc(-1 * var(--host-inset-inline, ${uiTokens.space.panel}));
  }
  ${group}[data-host-edge="bleed-inline"] > ${itemPartRefs.root}:not(:has(> ${itemPartRefs.line}), :has(> button${itemPartRefs.content})) {
    padding-inline: var(--host-inset-inline, ${uiTokens.space.panel});
  }
  ${group}[data-host-edge="bleed-inline"] > ${itemPartRefs.root}:has(> button${itemPartRefs.content}) {
    padding-inline-end: var(--host-inset-inline, ${uiTokens.space.panel});
  }
  ${group}[data-host-edge="bleed-inline"] > ${itemPartRefs.root} > :is(${itemPartRefs.line}, button${itemPartRefs.content}, ${itemPartRefs.panel}) {
    padding-inline: var(--host-inset-inline, ${uiTokens.space.panel});
  }
  ${group} > ${itemPartRefs.root} {
    border-radius: 0;
  }
  ${group} > ${itemPartRefs.root} + ${itemPartRefs.root} {
    border-top: ${uiTokens.line.width} solid ${uiTokens.line.divider};
  }
  ${group} > :is(button, a)${itemPartRefs.root}:focus-visible {
    ${ui.focus.inset}
  }
  @media (hover: hover) {
    ${group} > ${itemPartRefs.root}[data-closed]:not([data-selected], [data-current], :disabled) > ${itemPartRefs.line}:hover {
      background: ${uiTokens.state.hover};
    }
  }

  /* Keep the hit area and columns fixed. Expanded panels and explicitly framed items
     retain their own surface. Only the direct row paints an inset highlight. */
  ${group}:is([${variant}="inset"], [${variant}="range"]) > ${itemPartRefs.root} {
    & + ${itemPartRefs.root} {
      border-top-color: transparent;
    }
    &${plain} {
      position: relative;
      isolation: isolate;
      background: transparent;
      &::before {
        content: "";
        position: absolute;
        z-index: -1;
        pointer-events: none;
        inset-block: ${uiTokens.line.width};
        inset-inline: ${uiTokens.space.group};
        border-radius: ${uiTokens.radius.row};
        transition: background-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
      }
      &:is(button:enabled, a):hover,
      &:has(> button${itemPartRefs.content}:enabled:hover),
      &[data-closed] > ${itemPartRefs.line}:hover {
        background: transparent;
      }
      @media (hover: hover) {
        &:not([data-selected], [data-current], :disabled) {
          &:is(button, a):hover::before,
          &:has(> button${itemPartRefs.content}:enabled:hover)::before,
          &[data-closed]:has(> ${itemPartRefs.line}:hover)::before {
            background: ${uiTokens.state.hover};
          }
        }
      }
      &:is([data-selected], [data-current])::before {
        background: ${uiTokens.accent.selected};
      }
      &:is(button, a):focus-visible {
        outline: none;
        &::before {
          ${ui.focus.inset}
        }
        :where([data-meowtail-focus-modality="pointer"]) &::before {
          outline: none;
        }
      }
      @media (prefers-reduced-motion: reduce) {
        &::before { transition: none; }
      }
    }
  }
  /* Only the paint crosses the transparent borders. Each row keeps its own hit box
     and keyboard outline. Hidden, current and framed siblings break a run. */
  ${group}[${variant}="range"] > ${itemPartRefs.root}${plain} {
    border-block-width: ${uiTokens.line.width};
  }
  ${group}[${variant}="range"] > ${selected}:has(+ ${selected})::before {
    inset-block-end: calc(-1 * ${uiTokens.line.width});
    border-end-start-radius: 0;
    border-end-end-radius: 0;
  }
  ${group}[${variant}="range"] > ${selected} + ${selected}::before {
    inset-block-start: calc(-1 * ${uiTokens.line.width});
    border-start-start-radius: 0;
    border-start-end-radius: 0;
  }
`;
