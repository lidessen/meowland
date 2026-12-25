import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { chatTokens } from "./tokens";

import { ui } from "../utilities";
import type { Reasoning } from "../../chat/reasoning";
import type { ChatProcess } from "../../chat/process";
import { toolOptions } from "../../chat/tool.options";
import type { Tool } from "../../chat/tool";
import type { Collapsible } from "../../components/collapsible";
import type { Terminal } from "../../components/terminal";
const chatProcessPartRefs = parts<typeof ChatProcess>("chat-process");
const reasoning = parts<typeof Reasoning>("reasoning");
const toolPartRefs = parts<typeof Tool>("tool");
const disclosure = parts<typeof Collapsible>("collapsible");
const terminalPartRefs = parts<typeof Terminal>("terminal");
/** How far the chat type scale sits above the 14px body the row metrics were drawn at. */
const rowDelta = "--chat-row-delta";
/** Where a row's label begins; anything the row owns rather than sits beside starts here. */
const rowIndent = "--chat-row-indent";

export const chatRecordsStyles = css`
  /* One process row, shared by every disclosure row in the chat surface: a leading glyph box,
  a one-line label, and the pair of numbers that measures both. The rows are drawn at a 14px
  body, so the boxes ride the chat type scale: a host that enlarges the text moves the glyph
  box, the glyph, the line box and the label indent together instead of leaving fixed boxes
  around larger text. The pitch between rows stays the list's business. */
  :is(
  ${toolPartRefs.root},
  ${chatProcessPartRefs.root}
  ) {
    ${rowDelta}: calc(${chatTokens.fontBody} - 14px);
    /* Where a row's own label begins. What a row owns rather than sits beside — its
    description, and the rows a group holds — starts here, so a labeled group and the rows
    inside it read as one ladder instead of as peers. */
    ${rowIndent}: calc(${uiTokens.icon.size} + var(${rowDelta}, 0px) + ${chatTokens.leadingGap});
  }

  :is(
  ${toolPartRefs.header},
  ${chatProcessPartRefs.summary},
  :where(${chatProcessPartRefs.body}) ${reasoning.summary}
  ) {
    display: flex;
    align-items: center;
    gap: ${chatTokens.leadingGap};
    min-height: calc(${chatTokens.rowLine} + var(${rowDelta}, 0px));
    box-sizing: border-box;
    font-size: calc(${chatTokens.fontBody} - 1px);
    line-height: calc(${chatTokens.rowLine} + var(${rowDelta}, 0px));
  }

  :is(
  ${toolPartRefs.icon},
  ${chatProcessPartRefs.icon},
  ${chatProcessPartRefs.expandedIcon},
  :where(${chatProcessPartRefs.body}) ${reasoning.icon}
  ) {
    display: grid;
    place-items: center;
    width: calc(${uiTokens.icon.size} + var(${rowDelta}, 0px));
    height: calc(${uiTokens.icon.size} + var(${rowDelta}, 0px));
    flex: 0 0 auto;
  }

  /* Registered glyphs render two px under their box: the CSS edge overrides each svg's own
  size, so one row keeps one optical glyph size whatever icon the caller passes. */
  :is(
  ${toolPartRefs.icon},
  ${chatProcessPartRefs.icon},
  ${chatProcessPartRefs.expandedIcon},
  ${toolPartRefs.chevron}
  )
  svg {
    width: calc(14px + var(${rowDelta}, 0px));
    height: calc(14px + var(${rowDelta}, 0px));
  }

  ${toolPartRefs.root} {
    container: tool / inline-size;
    min-width: 0;
    display: grid;
    gap: 0;
    margin-top: 0;
    padding: 0;
    border: 0;
    border-radius: ${uiTokens.radius.lg};
    background: transparent;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.body};
  }

  ${toolPartRefs.header} {
    min-width: 0;
  }

  ${toolPartRefs.icon} {
    position: relative;
    border-radius: ${uiTokens.radius.xs};
    color: ${uiTokens.ink.tertiary};
    background: transparent;
    font-size: ${uiTokens.type.body};
    line-height: 1;
  }

  /* The state badge comes from shared/state-badge.styles.ts; the row only places it. */
  ${toolPartRefs.status} {
    margin-inline-start: 6px;
  }

  /* The host's account of the state: a second header line, aligned with the label. */
  ${toolPartRefs.header}:has(> ${toolPartRefs.fact}:not([hidden])) {
    flex-wrap: wrap;
    row-gap: 0;
  }
  ${toolPartRefs.fact} {
    flex: 1 0 100%;
    margin: -4px 0 2px;
    padding-inline-start: var(${rowIndent});
    font-weight: ${uiTokens.type.weight.regular};
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
    overflow-wrap: anywhere;
  }

  ${toolPartRefs.label} {
    flex: 0 1 auto;
    min-width: 0;
    overflow-wrap: anywhere;
    text-wrap: balance;
    color: ${uiTokens.ink.secondary};
    font-weight: ${uiTokens.type.weight.medium};
  }

  /* Beside a target the verb keeps its words; the target is what yields and truncates. */
  ${toolPartRefs.header}:has(> ${toolPartRefs.summary}) > ${toolPartRefs.label} {
    flex-shrink: 0;
    max-width: 50%;
  }

  /* What a row owns reads one step under its label: the row's size, regular weight, never
  larger than the line it hangs from. */
  ${toolPartRefs.detail},
  ${toolPartRefs.body} {
    min-width: 0;
    margin: 0;
    color: ${uiTokens.ink.secondary};
    font-family: ${uiTokens.type.sans};
    font-size: calc(${chatTokens.fontBody} - 1px);
    line-height: calc(${uiTokens.type.line.label} + var(${rowDelta}, 0px));
  }

  ${toolPartRefs.detail} {
    padding-inline-start: var(${rowIndent});
    color: ${uiTokens.ink.tertiary};
  }

  ${toolPartRefs.body} {
    margin-block: ${uiTokens.space.group};
    margin-inline-start: var(${rowIndent});
  }

  ${toolPartRefs.body} {
    display: grid;
    gap: ${uiTokens.space.group};
    overflow-wrap: anywhere;
  }
  ${toolPartRefs.root} [hidden] {
    display: none;
  }
  ${toolPartRefs.outputSummary} {
    margin: 0;
    color: ${uiTokens.ink.primary};
  }
  ${toolPartRefs.actions} {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: ${uiTokens.space.group};
  }
  ${toolPartRefs.input} ${terminalPartRefs.body},
  ${toolPartRefs.output} ${terminalPartRefs.body} {
    max-height: 24rem;
  }
  ${toolPartRefs.root}[data-status="running"] {
    color: ${uiTokens.ink.tertiary};
  }

  ${toolPartRefs.root}[data-status="error"] {
    color: ${uiTokens.ink.tertiary};
  }

  ${chatProcessPartRefs.root} {
    min-width: 0;
    border: 0;
    background: transparent;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.body};
  }

  ${chatProcessPartRefs.summary} {
    display: flex;
    width: fit-content;
    max-width: 100%;
    padding: 0;
    list-style: none;
    cursor: pointer;
    user-select: none;
    border-radius: ${uiTokens.radius.lg};
  }

  ${chatProcessPartRefs.label} {
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  ${chatProcessPartRefs.summary}::-webkit-details-marker {
    display: none;
  }

  ${chatProcessPartRefs.icon},
  ${chatProcessPartRefs.expandedIcon} {
    transform: rotate(0deg);
    transition: transform ${uiTokens.motion.settle} ${uiTokens.motion.ease};
  }

  ${chatProcessPartRefs.root}[open]:not([data-process-icon="custom"]) > ${chatProcessPartRefs.summary} > ${chatProcessPartRefs.icon} {
    transform: rotate(90deg);
  }

  ${chatProcessPartRefs.expandedIcon} {
    display: none;
  }

  ${chatProcessPartRefs.root}[open][data-process-icon="custom"] > ${chatProcessPartRefs.summary} > ${chatProcessPartRefs.icon} {
    display: none;
  }

  ${chatProcessPartRefs.root}[open] > ${chatProcessPartRefs.summary} > ${chatProcessPartRefs.expandedIcon} {
    display: grid;
  }

  ${chatProcessPartRefs.summary}:hover {
    color: ${uiTokens.ink.secondary};
  }

  ${chatProcessPartRefs.summary}:focus-visible {
    ${ui.focus.ring}
  }

  /* A group's contents belong to its row, so they hang under its label instead of lining up
  with it; the step the summary keeps above them is the same "attached" step a row keeps
  before its own body. */
  ${chatProcessPartRefs.body} {
    margin: 0 0 ${uiTokens.space.group};
    padding-block: ${uiTokens.space.group} 0;
    padding-inline: var(${rowIndent}) 0;
    border-inline-start: 0;
    color: ${uiTokens.ink.secondary};
    font-size: calc(${chatTokens.fontBody} - 1px);
    line-height: calc(${uiTokens.type.line.label} + var(${rowDelta}, 0px));
  }

  /* A process owns row pitch and label alignment, even through a layout wrapper. */
  ${chatProcessPartRefs.body} ${reasoning.root} {
    padding-block: 0;
  }
  ${chatProcessPartRefs.body} ${reasoning.body} {
    padding-inline-start: var(${rowIndent});
  }

  ${chatProcessPartRefs.body} > :first-child {
    margin-top: 0;
  }

  ${chatProcessPartRefs.body} > :last-child {
    margin-bottom: 0;
  }

  ${chatProcessPartRefs.body} > p + p {
    margin-top: ${uiTokens.space.group};
  }

  ${toolPartRefs.root}[data-tool-interactive="true"] {
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }

  ${toolPartRefs.root}[data-tool-interactive="true"] + ${toolPartRefs.root} {
    margin-top: 0;
  }

  /* An interactive row is a summary or an action button, and both start from the same chrome:
  the row's own text, no control surface of their own, and one focus stop. */
  ${toolPartRefs.root}[data-tool-interactive="true"] > ${toolPartRefs.header} {
    position: relative;
    width: 100%;
    max-width: 100%;
    padding: 0;
    border: 0;
    appearance: none;
    background: none;
    color: inherit;
    font-family: inherit;
    text-align: left;
    cursor: pointer;
    list-style: none;
    border-radius: ${uiTokens.radius.lg};
  }

  /* The chevron swaps with the leading glyph, so it centres in the row whatever height the
  row takes — a coarse pointer raises it, and a wrapping label grows it. */
  ${toolPartRefs.root}[data-tool-interactive="true"] ${toolPartRefs.chevron} {
    position: absolute;
    left: 0;
    inset-block: 0;
    margin-block: auto;
    display: grid;
    place-items: center;
    width: calc(${uiTokens.icon.size} + var(${rowDelta}, 0px));
    height: calc(${uiTokens.icon.size} + var(${rowDelta}, 0px));
    opacity: 0;
    transition:
      opacity ${uiTokens.motion.settle} ${uiTokens.motion.ease},
      transform ${uiTokens.motion.settle} ${uiTokens.motion.ease};
  }

  ${toolPartRefs.root}[open] ${toolPartRefs.chevron} {
    transform: rotate(90deg);
  }

  ${toolPartRefs.header}:is(:hover, :focus-visible) > ${toolPartRefs.chevron} {
    opacity: 1;
  }

  ${toolPartRefs.header}:is(:hover, :focus-visible) > ${toolPartRefs.icon} {
    opacity: 0;
  }

  ${toolPartRefs.root}[data-tool-collapsible="true"] > ${toolPartRefs.header}::-webkit-details-marker {
    display: none;
  }

  ${toolPartRefs.root}[data-tool-interactive="true"] ${toolPartRefs.icon} {
    border-radius: 0;
    font-size: 0;
    transition: transform ${uiTokens.motion.settle} ${uiTokens.motion.ease};
  }

  ${toolPartRefs.root}[data-tool-interactive="true"] ${toolPartRefs.label} {
    overflow-wrap: anywhere;
  }

  ${toolPartRefs.root}[data-tool-interactive="true"] > ${toolPartRefs.header}:hover ${toolPartRefs.label} {
    color: ${uiTokens.ink.primary};
  }

  ${toolPartRefs.root}[data-tool-interactive="true"] > ${toolPartRefs.header}:hover {
    color: ${uiTokens.ink.secondary};
  }

  ${toolPartRefs.summary} {
    display: block;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    flex: 0 1 auto;
    margin-inline-start: 2px;
    color: ${uiTokens.ink.tertiary};
  }

  /* The state mark leads only a row-density call; elsewhere the tool icon leads. */
  ${toolPartRefs.mark} {
    display: none;
  }
  ${toolPartRefs.duration} {
    flex: none;
    margin-inline-start: auto;
    padding-inline-start: ${uiTokens.space.group};
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.caption};
    font-variant-numeric: tabular-nums;
    white-space: nowrap;
  }
  /* The terminal already has a reading inset. When it is the only content of a
     disclosure directly owned by a tool, keep the disclosure's gutter for text only. */
  ${toolPartRefs.body} > ${disclosure.root} > ${disclosure.content}:has(> ${terminalPartRefs.root}:only-child) {
    padding-inline: 0;
  }

  /* A narrow host gives each fact a readable line instead of making two thin text columns. */
  @container tool (max-width: 400px) {
    /* Disclosures bring their own leading glyph. Align them with the tool glyph so
       the labels share a column and terminal content can use the entire row. */
    ${toolPartRefs.body}:has(> ${disclosure.root}):not(:has(> :not(${disclosure.root}, ${toolPartRefs.actions}))) {
      margin-inline-start: 0;
    }
    ${toolPartRefs.header} {
      display: grid;
      grid-template-columns: calc(${uiTokens.icon.size} + var(${rowDelta}, 0px)) minmax(0, 1fr);
      align-items: start;
      row-gap: 0;
    }
    ${toolPartRefs.icon} {
      grid-column: 1;
      grid-row: 1;
      align-self: start;
      margin-block-start: calc(
        (
            (${chatTokens.rowLine} + var(${rowDelta}, 0px)) -
              (${uiTokens.icon.size} + var(${rowDelta}, 0px))
          ) /
          2
      );
    }
    ${toolPartRefs.label},
    ${toolPartRefs.summary},
    ${toolPartRefs.status} {
      grid-column: 2;
      margin-inline-start: 0;
    }
    ${toolPartRefs.status} {
      justify-self: start;
      margin-block: 2px;
    }
    ${toolPartRefs.header}:has(> ${toolPartRefs.status}:not([hidden])):not(:has(> ${toolPartRefs.duration}:not([hidden]))) {
      grid-template-columns: calc(${uiTokens.icon.size} + var(${rowDelta}, 0px)) minmax(0, 1fr) auto;
      > ${toolPartRefs.label} {
        max-width: none;
      }
      > ${toolPartRefs.status} {
        grid-column: 3;
        grid-row: 1;
      }
      > ${toolPartRefs.summary}, > ${toolPartRefs.fact} {
        grid-column: 2 / -1;
      }
    }
    ${toolPartRefs.fact} {
      grid-column: 2;
      margin: 0;
      padding-inline-start: 0;
    }
    ${toolPartRefs.root}[data-tool-interactive="true"] ${toolPartRefs.chevron} {
      inset-block: auto;
      top: calc(
        (
            (${chatTokens.rowLine} + var(${rowDelta}, 0px)) -
              (${uiTokens.icon.size} + var(${rowDelta}, 0px))
          ) /
          2
      );
      margin-block: 0;
    }
  }

  @media (pointer: coarse) {
    ${chatProcessPartRefs.summary},
    ${chatProcessPartRefs.body} ${reasoning.summary},
    ${toolPartRefs.root}[data-tool-interactive="true"] > ${toolPartRefs.header} {
      min-height: ${uiTokens.control.regular};
    }
  }

  @media (prefers-reduced-motion: reduce) {
    ${chatProcessPartRefs.icon},
    ${toolPartRefs.root}[data-tool-interactive="true"] ${toolPartRefs.icon} {
      transition: none;
    }
  }

  .tool-sections {
    display: grid;
    gap: 0;
    min-width: 0;
  }

  .tool-sections > section {
    box-sizing: border-box;
    display: grid;
    grid-template-columns: max-content minmax(0, 1fr);
    column-gap: ${uiTokens.space.group};
    align-items: baseline;
    min-width: 0;
    padding-block: ${uiTokens.space.group};
  }

  .tool-sections > section + section {
    border-top: 1px solid ${uiTokens.line.divider};
  }

  .tool-sections h4 {
    align-self: start;
    margin: 0;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.caption};
    font-weight: ${uiTokens.type.weight.medium};
    font-family: ${uiTokens.type.sans};
    line-height: ${uiTokens.type.line.caption};
  }

  .tool-sections p {
    margin: 0;
    color: ${uiTokens.ink.secondary};
    font-family: ${uiTokens.type.sans};
    font-size: ${uiTokens.type.body};
    line-height: ${uiTokens.type.line.reading};
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }

  ${toolPartRefs.root}[data-tool-interactive="true"] > ${toolPartRefs.header}:focus-visible {
    outline: none;
  }

  ${toolPartRefs.header}:focus-visible > ${toolPartRefs.chevron} {
    ${ui.focus.ring}
    border-radius: ${uiTokens.radius.xs};
  }

  ${toolPartRefs.body} {
    min-width: 0;
    overflow-wrap: anywhere;
  }

  ${toolPartRefs.body} pre {
    margin: 4px 0;
    padding: 12px 16px;
    max-width: 100%;
    max-height: 260px;
    overflow: auto;
    border: 0;
    border-radius: ${uiTokens.radius.xl};
    background: ${uiTokens.surface.fill};
    font: ${uiTokens.type.caption} / ${uiTokens.type.line.code} ${uiTokens.type.mono};
    white-space: pre-wrap;
  }

  @media (prefers-reduced-motion: reduce) {
    ${toolPartRefs.chevron} {
      transition: none;
    }
  }

  /* Row density: one line at any width, for a run timeline. The state glyph replaces the tool
     icon, the target truncates, the duration ends the line, and the state word stays readable
     only to assistive technology. These rules outrank the narrow-host grid above. */
  ${toolPartRefs.root}[${toolOptions.attribute("density")}="row"] > ${toolPartRefs.header} {
    display: flex;
    flex-wrap: nowrap;
    align-items: center;
    gap: ${chatTokens.leadingGap};
  }
  ${toolPartRefs.root}[${toolOptions.attribute("density")}="row"] ${toolPartRefs.icon} {
    display: none;
  }
  ${toolPartRefs.root}[${toolOptions.attribute("density")}="row"] ${toolPartRefs.mark} {
    display: inline-grid;
    place-items: center;
    width: calc(${uiTokens.icon.size} + var(${rowDelta}, 0px));
    flex: none;
  }
  ${toolPartRefs.root}[${toolOptions.attribute("density")}="row"] :is(${toolPartRefs.label}, ${toolPartRefs.summary}) {
    grid-column: auto;
    margin-inline-start: 0;
    white-space: nowrap;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  ${toolPartRefs.root}[${toolOptions.attribute("density")}="row"] ${toolPartRefs.label} {
    flex: 0 0 auto;
    max-width: 55%;
    font-family: ${uiTokens.type.mono};
    font-size: ${uiTokens.type.code};
  }
  ${toolPartRefs.root}[${toolOptions.attribute("density")}="row"] ${toolPartRefs.summary} {
    flex: 1 1 auto;
  }
  ${toolPartRefs.root}[${toolOptions.attribute("density")}="row"] ${toolPartRefs.status} {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  ${toolPartRefs.root}[${toolOptions.attribute("density")}="row"] ${toolPartRefs.fact} {
    display: none;
  }
`;
