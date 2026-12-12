import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { ui } from "../utilities";

import type { Item } from "../../components/item";
import type { ItemGroup } from "../../components/item-group";
import { itemGroupOptions } from "../../components/item-group.options";
import { itemOptions } from "../../components/item.options";
const itemGroupPartRefs = parts<typeof ItemGroup>("item-group");
const itemPartRefs = parts<typeof Item>("item");
const group = itemGroupPartRefs.root;

export const itemGroupStyles = css`
  ${group} {
    display: grid;
    overflow: hidden;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.card};
    background: ${uiTokens.surface.raised};
    box-shadow: ${uiTokens.shadow.raised};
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
  ${group}[${itemGroupOptions.attribute("variant")}="inset"] > ${itemPartRefs.root} {
    & + ${itemPartRefs.root} {
      border-top-color: transparent;
    }
    &:not([data-open], [aria-expanded="true"], [${itemOptions.attribute("tone")}="accent"], [${itemOptions.attribute("variant")}="outline"]) {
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
`;
