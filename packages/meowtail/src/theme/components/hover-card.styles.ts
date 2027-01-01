import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { HoverCard } from "../../components/hover-card";
import { ui } from "../utilities";
const hoverCardPartRefs = parts<typeof HoverCard>("hover-card");
export const hoverCardStyles = css`
  ${hoverCardPartRefs.root} {
    display: block;
    min-width: 0;
  }
  ${hoverCardPartRefs.content} {
    width: 244px;
    padding: 12px 16px;
    border: 0;
    border-radius: ${uiTokens.radius.overlay};
    max-block-size: min(420px, var(--available-height, 90dvh));
    overflow: auto;
    overflow-wrap: anywhere;
    background: ${uiTokens.inverse.surface};
    color: ${uiTokens.inverse.ink};
    box-shadow: ${uiTokens.shadow.float};
  }
  ${hoverCardPartRefs.root}[data-option-hover-card-variant="preview"] > ${hoverCardPartRefs.content} {
    background: ${uiTokens.surface.overlay};
    color: ${uiTokens.ink.primary};
  }
  ${hoverCardPartRefs.copy} {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    column-gap: 12px;
    align-items: start;
    cursor: pointer;
  }
  ${hoverCardPartRefs.body} {
    min-width: 0;
  }
  /* The copy cue sits on the first line; it fades the card's own ink so it reads on either surface. */
  ${hoverCardPartRefs.hint} {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    min-height: ${uiTokens.type.line.body};
    white-space: nowrap;
    color: color-mix(in srgb, currentColor 60%, transparent);
    font: ${uiTokens.type.weight.medium} ${uiTokens.type.caption} / ${uiTokens.type.line.caption}
      ${uiTokens.type.sans};
  }
  ${hoverCardPartRefs.hint} svg {
    width: ${uiTokens.icon.small};
    height: ${uiTokens.icon.small};
  }
  ${hoverCardPartRefs.copy}:hover ${hoverCardPartRefs.hint} {
    color: inherit;
  }
  ${hoverCardPartRefs.content} a {
    color: inherit;
    text-underline-offset: 3px;
  }
  ${hoverCardPartRefs.copy}:focus-visible {
    ${ui.focus.inset}
    border-radius: ${uiTokens.radius.md};
  }
  /* Copied: the cue turns into a check and the copied label, at full ink. */
  ${hoverCardPartRefs.hint} svg + svg,
  ${hoverCardPartRefs.copy}[data-copy-state="copied"] ${hoverCardPartRefs.hint} svg:first-of-type {
    display: none;
  }
  ${hoverCardPartRefs.copy}[data-copy-state="copied"] ${hoverCardPartRefs.hint} svg + svg {
    display: block;
  }
  ${hoverCardPartRefs.copy}[data-copy-state="copied"] ${hoverCardPartRefs.hint} {
    color: inherit;
  }
  /* The live status is announced, and shown only for a failure, on its own line below the content. */
  ${hoverCardPartRefs.feedback} {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  ${hoverCardPartRefs.copy}[data-copy-state="failed"] ${hoverCardPartRefs.feedback} {
    position: static;
    grid-column: 1 / -1;
    width: auto;
    height: auto;
    margin-top: 4px;
    overflow: visible;
    clip-path: none;
    white-space: normal;
    font: ${uiTokens.type.caption} / ${uiTokens.type.line.caption} ${uiTokens.type.sans};
  }
  ${hoverCardPartRefs.root}[data-option-hover-card-variant="preview"]
  ${hoverCardPartRefs.copy}[data-copy-state="failed"] ${hoverCardPartRefs.feedback} {
    color: ${uiTokens.status.danger};
  }
  @media (forced-colors: active) {
    ${hoverCardPartRefs.content} {
      border: 1px solid CanvasText;
    }
  }
`;
