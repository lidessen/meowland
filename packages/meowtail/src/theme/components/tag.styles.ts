import { css, parts } from "meowcss/meowjsx";

import { uiTokens } from "../tokens";

import type { Tag } from "../../components/tag";
import { tagOptions } from "../../components/tag.options";
const tagPartRefs = parts<typeof Tag>("tag");
const root = tagPartRefs.root;

const remove = tagPartRefs.remove;

export const tagStyles = css`
  ${root} {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    padding: 2px 8px;
    border-radius: ${uiTokens.radius.sm};
    background: ${uiTokens.surface.fill};
    color: ${uiTokens.ink.chip};
    font: ${uiTokens.type.caption} / ${uiTokens.type.line.caption} ${uiTokens.type.sans};
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  ${root} {
    ${tagOptions.when({ tone: "accent" })} {
      background: ${uiTokens.accent.selected};
      color: ${uiTokens.accent.ink};
      font-weight: ${uiTokens.type.weight.semibold};
    }
    /* Amber is the lightest status hue, so its ink leans 15% toward the primary ink: darker on a
       light surface, lighter on a dark one, and at least 4.5:1 on its own tint in every theme. */
    ${tagOptions.when({ tone: "warning" })} {
      background: ${uiTokens.status.warningSoft};
      color: color-mix(in srgb, ${uiTokens.status.warning} 85%, ${uiTokens.ink.primary});
      font-weight: ${uiTokens.type.weight.semibold};
    }
    ${tagOptions.when({ tone: "success" })} {
      background: ${uiTokens.status.successSoft};
      color: ${uiTokens.status.success};
      font-weight: ${uiTokens.type.weight.semibold};
    }
    ${tagOptions.when({ tone: "danger" })} {
      background: ${uiTokens.status.dangerSoft};
      color: ${uiTokens.status.danger};
      font-weight: ${uiTokens.type.weight.semibold};
    }
    ${tagOptions.when({ kind: "count" })} {
      min-width: 18px;
      height: 18px;
      padding: 0 6px;
      border-radius: ${uiTokens.radius.full};
      corner-shape: round;
      font-size: ${uiTokens.type.micro};
      line-height: 1;
      font-weight: ${uiTokens.type.weight.semibold};
    }
    ${tagOptions.when({ kind: "path" })} {
      display: inline-block;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      vertical-align: baseline;
      padding: 1px 6px;
      border-radius: ${uiTokens.radius.xs};
      background: ${uiTokens.surface.tint};
      color: ${uiTokens.ink.primary};
      font-family: ${uiTokens.type.mono};
      font-weight: ${uiTokens.type.weight.regular};
    }
  }
  /* A removable tag keeps its label and ends in a small round control inside the same capsule. */
  ${root}[data-removable="true"] {
    gap: 2px;
    padding-inline-end: 2px;
  }
  ${remove} {
    display: inline-grid;
    place-items: center;
    flex: none;
    width: 16px;
    height: 16px;
    padding: 0;
    border: 0;
    border-radius: ${uiTokens.radius.full};
    corner-shape: round;
    background: transparent;
    color: inherit;
    opacity: 0.6;
    cursor: pointer;
    transition:
      opacity ${uiTokens.motion.response} ${uiTokens.motion.ease},
      background ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${remove} svg {
    width: 12px;
    height: 12px;
  }
  ${remove}:hover {
    opacity: 1;
    background: ${uiTokens.state.hover};
  }
  ${remove}:focus-visible {
    opacity: 1;
    outline: 2px solid ${uiTokens.state.focus};
    outline-offset: 0;
  }
  @media (pointer: coarse) {
    ${remove} {
      width: 24px;
      height: 24px;
    }
  }
`;
