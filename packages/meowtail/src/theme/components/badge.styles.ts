import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Badge } from "../../components/badge";
import { badgeOptions } from "../../components/badge.options";

const badge = parts<typeof Badge>("badge").root;

export const badgeStyles = css`
  ${badge} {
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
  }
`;
