import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { chatTokens } from "../chat/tokens";
import { ui } from "../utilities";

import type { Sources } from "../../components/sources";
import { sourcesOptions } from "../../components/sources.options";
const sourcesPartRefs = parts<typeof Sources>("sources");
/** How far the chat type scale sits above the 14px body the row metrics were drawn at. */
const rowDelta = "--chat-row-delta";
/** Where a row's label begins; anything the row owns rather than sits beside starts here. */
const rowIndent = "--chat-row-indent";
const listVariant = `[${sourcesOptions.attribute("variant")}="list"]`;
export const sourcesStyles = css`
  ${sourcesPartRefs.root}${listVariant} {
    min-width: 0;
    padding: 12px 14px;
    border-radius: ${uiTokens.radius.card};
    background: ${uiTokens.surface.fill};
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.line.bodyCompact} ${uiTokens.type.sans};
  }
  ${sourcesPartRefs.answer} {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    margin-bottom: 8px;
  }
  ${sourcesPartRefs.root}${listVariant} > ${sourcesPartRefs.list} {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0;
    padding-inline-start: 2.5em;
    max-height: 320px;
    overflow: auto;
  }
  ${sourcesPartRefs.root}${listVariant} ${sourcesPartRefs.link} {
    color: ${uiTokens.status.info};
    font-weight: ${uiTokens.type.weight.medium};
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  ${sourcesPartRefs.root}${listVariant} ${sourcesPartRefs.link}:hover {
    text-decoration: underline dotted;
    text-underline-offset: 3px;
  }
  ${sourcesPartRefs.root}${listVariant} ${sourcesPartRefs.description} {
    margin-top: 2px;
    color: ${uiTokens.ink.secondary};
    font: ${uiTokens.type.label} / ${uiTokens.type.line.label} ${uiTokens.type.sans};
    overflow-wrap: anywhere;
  }
  ${sourcesPartRefs.root}${listVariant} ${sourcesPartRefs.meta} {
    margin-top: 4px;
    color: ${uiTokens.ink.tertiary};
    font: ${uiTokens.type.caption} / ${uiTokens.type.line.caption} ${uiTokens.type.sans};
  }
  /* The disclosure row Sources shares with chat tool and process rows: a leading glyph box, a
     one-line label and the pair of numbers that measures both, riding the chat type scale. */
  ${sourcesPartRefs.root} {
    ${rowDelta}: calc(${chatTokens.fontBody} - 14px);
    /* Where a row's own label begins. What a row owns rather than sits beside — its
    description, and the rows a group holds — starts here, so a labeled group and the rows
    inside it read as one ladder instead of as peers. */
    ${rowIndent}: calc(${uiTokens.icon.size} + var(${rowDelta}, 0px) + ${chatTokens.leadingGap});
  }
  ${sourcesPartRefs.summary} {
    display: flex;
    align-items: center;
    gap: ${chatTokens.leadingGap};
    min-height: calc(${chatTokens.rowLine} + var(${rowDelta}, 0px));
    box-sizing: border-box;
    font-size: calc(${chatTokens.fontBody} - 1px);
    line-height: calc(${chatTokens.rowLine} + var(${rowDelta}, 0px));
  }
  ${sourcesPartRefs.icon} {
    display: grid;
    place-items: center;
    width: calc(${uiTokens.icon.size} + var(${rowDelta}, 0px));
    height: calc(${uiTokens.icon.size} + var(${rowDelta}, 0px));
    flex: 0 0 auto;
  }
  ${sourcesPartRefs.icon}
  svg {
    width: calc(14px + var(${rowDelta}, 0px));
    height: calc(14px + var(${rowDelta}, 0px));
  }
  ${sourcesPartRefs.icon} {
    transform: rotate(0deg);
    transition: transform ${uiTokens.motion.settle} ${uiTokens.motion.ease};
  }
  ${sourcesPartRefs.root}[open] > ${sourcesPartRefs.summary} > ${sourcesPartRefs.icon} {
    transform: rotate(90deg);
  }
  @media (prefers-reduced-motion: reduce) {
    ${sourcesPartRefs.icon} {
      transition: none;
    }
  }
  ${sourcesPartRefs.summary}:focus-visible {
    ${ui.focus.ring}
  }
  ${sourcesPartRefs.root} {
    margin-top: 16px;
    padding-top: 0;
    border-top: 0;
    color: ${uiTokens.ink.tertiary};
    font-size: calc(${chatTokens.fontBody} - 1px);
  }
  ${sourcesPartRefs.summary} {
    list-style: none;
    cursor: pointer;
  }
  ${sourcesPartRefs.summary}::-webkit-details-marker {
    display: none;
  }
  ${sourcesPartRefs.summary}::marker {
    content: "";
  }
  ${sourcesPartRefs.list} {
    display: grid;
    gap: 10px;
    margin: 8px 0 0;
    padding: 0;
    list-style: none;
    max-height: 320px;
    overflow-y: auto;
  }
  ${sourcesPartRefs.item} {
    display: grid;
    gap: 2px;
    min-width: 0;
  }
  ${sourcesPartRefs.link} {
    color: ${uiTokens.status.info};
    font-size: ${uiTokens.type.body};
    font-weight: ${uiTokens.type.weight.medium};
    line-height: ${uiTokens.type.line.bodyCompact};
    text-decoration: none;
    overflow-wrap: anywhere;
    text-underline-offset: 3px;
  }
  ${sourcesPartRefs.link}:is(:hover, :focus-visible) {
    text-decoration: underline dotted;
  }
  ${sourcesPartRefs.description} {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
    line-height: ${uiTokens.type.line.label};
    overflow-wrap: anywhere;
  }
  @media (pointer: coarse) {
    ${sourcesPartRefs.summary} {
      min-height: ${uiTokens.control.regular};
    }
  }
`;
