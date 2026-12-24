import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Badge } from "../../components/badge";
import { badgeOptions } from "../../components/badge.options";

const badgeParts = parts<typeof Badge>("badge");
const badge = badgeParts.root;
const remove = badgeParts.remove;

export const badgeStyles = css`
  ${badge} {
    white-space: nowrap;
    flex-shrink: 0;
    --meowtail-badge-ink: ${uiTokens.ink.tertiary};
    --meowtail-badge-fill: ${uiTokens.surface.fill};
    --meowtail-badge-solid: ${uiTokens.ink.primary};
    --meowtail-badge-line: ${uiTokens.line.control};
    display: inline-flex;
    align-items: center;
    justify-content: center;
    box-sizing: border-box;
    min-height: 24px;
    padding: 0 8px;
    border-radius: ${uiTokens.radius.full};
    corner-shape: round;
    color: var(--meowtail-badge-ink);
    background: var(--meowtail-badge-fill);
    font: ${uiTokens.type.weight.regular} ${uiTokens.type.caption} / ${uiTokens.type.line.caption}
      ${uiTokens.type.sans};
    font-variant-numeric: tabular-nums;

    ${badgeOptions.when({ tone: "accent" })} {
      --meowtail-badge-ink: ${uiTokens.accent.ink};
      --meowtail-badge-fill: ${uiTokens.accent.soft};
      --meowtail-badge-solid: ${uiTokens.accent.base};
      --meowtail-badge-line: ${uiTokens.accent.line};
    }
    ${badgeOptions.when({ tone: "danger" })} {
      --meowtail-badge-ink: ${uiTokens.status.danger};
      --meowtail-badge-fill: ${uiTokens.status.dangerSoft};
      --meowtail-badge-solid: ${uiTokens.action.danger};
      --meowtail-badge-line: color-mix(in srgb, ${uiTokens.status.danger} 35%, transparent);
    }
    ${badgeOptions.when({ tone: "success" })} {
      --meowtail-badge-ink: color-mix(
        in srgb,
        ${uiTokens.status.success} 85%,
        ${uiTokens.ink.primary}
      );
      --meowtail-badge-fill: ${uiTokens.status.successSoft};
      --meowtail-badge-solid: ${uiTokens.status.success};
      --meowtail-badge-line: color-mix(in srgb, ${uiTokens.status.success} 35%, transparent);
    }
    ${badgeOptions.when({ tone: "warning" })} {
      --meowtail-badge-ink: color-mix(
        in srgb,
        ${uiTokens.status.warning} 85%,
        ${uiTokens.ink.primary}
      );
      --meowtail-badge-fill: ${uiTokens.status.warningSoft};
      --meowtail-badge-solid: ${uiTokens.status.warning};
      --meowtail-badge-line: color-mix(in srgb, ${uiTokens.status.warning} 35%, transparent);
    }
    ${badgeOptions.when({ size: "small" })} {
      min-width: 20px;
      min-height: 20px;
      padding: 1px 6px;
      font-size: ${uiTokens.type.micro};
      line-height: ${uiTokens.type.line.micro};
      font-weight: ${uiTokens.type.weight.medium};
    }
    ${badgeOptions.when({ variant: "soft", tone: "neutral" })} {
      color: ${uiTokens.ink.secondary};
    }
    ${badgeOptions.when({ variant: "outline" })} {
      border: 1px solid var(--meowtail-badge-line);
      background: transparent;
    }
    ${badgeOptions.when({ variant: "solid" })} {
      background: var(--meowtail-badge-solid);
      color: ${uiTokens.action.onPrimary};
    }
    ${badgeOptions.when({ variant: "quiet" })} {
      background: transparent;
    }
    /* A path, identifier or version: monospace on a quiet tint, clipped rather than wrapped. */
    ${badgeOptions.when({ variant: "mono" })} {
      display: inline-block;
      max-width: 100%;
      overflow: hidden;
      text-overflow: ellipsis;
      white-space: nowrap;
      vertical-align: baseline;
      min-height: 0;
      padding: 1px 6px;
      border-radius: ${uiTokens.radius.xs};
      background: ${uiTokens.surface.tint};
      color: ${uiTokens.ink.primary};
      font-family: ${uiTokens.type.mono};
      font-weight: ${uiTokens.type.weight.regular};
    }
  }
  /* A removable badge keeps its label and ends in a small round control inside the same capsule. */
  ${badge}[data-removable="true"] {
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
  @media (hover: hover) {
    ${remove}:hover:not(:disabled) {
      opacity: 1;
      background: ${uiTokens.state.hover};
    }
  }
  ${remove}:active:not(:disabled) {
    opacity: 1;
    background: ${uiTokens.state.active};
  }
  ${remove}:disabled {
    cursor: default;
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
  @media (prefers-reduced-motion: reduce) {
    ${remove} {
      transition: none;
    }
  }
`;
