import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { SegmentedControl } from "../../components/segmented-control";
import { ui } from "../utilities";
const part = parts<typeof SegmentedControl>("segmented-control");
export const segmentedControlStyles = css`
  ${part.root} {
    width: fit-content;
    max-width: 100%;
    min-width: 0;
    margin: 0;
    padding: 0;
    border: 0;
  }
  ${part.label} {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
  }
  ${part.list} {
    display: flex;
    gap: 2px;
    padding: ${uiTokens.control.trackInset};
    border-radius: calc(${uiTokens.radius.controlSmall} + ${uiTokens.control.trackInset});
    background: ${uiTokens.surface.fill};
    box-shadow: inset 0 0 0 ${uiTokens.line.width} ${uiTokens.line.divider};
  }
  ${part.item} {
    position: relative;
    flex: 1 1 auto;
    min-width: 0;
    cursor: pointer;
  }
  :where(${part.item}[data-readonly]) {
    cursor: default;
  }
  ${part.item} > input {
    position: absolute;
    opacity: 0;
    width: 100%;
    height: 100%;
    margin: 0;
    cursor: inherit;
  }
  ${part.itemContent} {
    display: block;
    box-sizing: border-box;
    min-height: calc(${uiTokens.control.regular} - 2 * ${uiTokens.control.trackInset});
    padding: 4px 12px;
    border-radius: ${uiTokens.radius.controlSmall};
    text-align: center;
    font: ${uiTokens.type.weight.medium} ${uiTokens.type.body} / ${uiTokens.type.line.body}
      ${uiTokens.type.sans};
    color: ${uiTokens.ink.secondary};
    transition:
      background-color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      box-shadow ${uiTokens.motion.settle} ${uiTokens.motion.ease};
  }
  @media (hover: hover) {
    ${part.item}:not([data-checked], [data-disabled], [data-readonly]):hover > ${part.itemContent} {
      color: ${uiTokens.ink.primary};
      background: ${uiTokens.state.hover};
    }
  }
  ${part.item}:not([data-checked], [data-disabled], [data-readonly]):active > ${part.itemContent} {
    background: ${uiTokens.state.active};
  }
  ${part.item}[data-checked] > ${part.itemContent} {
    background: ${uiTokens.control.thumb};
    color: ${uiTokens.ink.primary};
    font-weight: ${uiTokens.type.weight.semibold};
    box-shadow: ${uiTokens.shadow.thumb};
  }
  ${part.item}[data-checked]:not([data-disabled], [data-readonly]):active > ${part.itemContent} {
    box-shadow: ${uiTokens.shadow.pressed};
  }
  ${part.item}:has(> input:focus-visible) > ${part.itemContent} {
    ${ui.focus.inset}
  }
  ${part.item}[data-disabled] {
    cursor: not-allowed;
  }
  ${part.item}[data-disabled] > ${part.itemContent} {
    color: ${uiTokens.ink.tertiary};
    opacity: 0.55;
    box-shadow: none;
    cursor: not-allowed;
  }
  ${part.count} {
    color: ${uiTokens.ink.tertiary};
    font-variant-numeric: tabular-nums;
    font-weight: ${uiTokens.type.weight.regular};
  }
  @media (forced-colors: active) {
    ${part.list} {
      outline: 1px solid CanvasText;
    }
    ${part.item}[data-checked] > ${part.itemContent} {
      background: Highlight;
      color: HighlightText;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${part.itemContent} {
      transition: none;
    }
  }
`;
