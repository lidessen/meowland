import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { SearchResults } from "../../components/search-results";
import type { StatusDot } from "../../components/status-dot";
import type { Terminal } from "../../components/terminal";
import type { ScrollArea } from "../../components/scroll-area";
import { ui } from "../utilities";
const searchResultsPartRefs = parts<typeof SearchResults>("search-results");
const statusDotPartRefs = parts<typeof StatusDot>("status-dot");
const terminalPartRefs = parts<typeof Terminal>("terminal");
const scrollAreaPartRefs = parts<typeof ScrollArea>("scroll-area");
export const terminalStyles = css`
  ${terminalPartRefs.root} {
    --scroll-area-gutter: 0px;
    min-width: 0;
    overflow: hidden;
    border-radius: ${uiTokens.radius.card};
    background: ${uiTokens.surface.fill};
    color: ${uiTokens.ink.primary};
  }
  ${terminalPartRefs.header} {
    display: flex;
    align-items: start;
    gap: 12px;
    padding: 8px 14px;
    background: ${uiTokens.surface.fill};
    font: ${uiTokens.type.micro} / ${uiTokens.type.line.caption} ${uiTokens.type.sans};
  }
  ${terminalPartRefs.title} {
    min-width: 0;
    flex: 1;
    overflow-wrap: anywhere;
  }
  ${terminalPartRefs.actions}, ${terminalPartRefs.toggle} {
    border: 0;
    background: transparent;
    color: ${uiTokens.ink.secondary};
    font: inherit;
    cursor: pointer;
    padding: 0;
  }
  ${terminalPartRefs.body} {
    width: auto;
    height: auto;
    padding: 12px 14px;
    overflow: auto;
    font: ${uiTokens.type.code} / ${uiTokens.type.line.body} ${uiTokens.type.mono};
  }
  /* A disclosure already names the output. An untitled terminal keeps its copy
     action at the trailing edge, with one shared gap before the first line. */
  ${terminalPartRefs.header} > ${terminalPartRefs.actions}:only-child {
    margin-inline-start: auto;
  }
  ${terminalPartRefs.header}:has(> ${terminalPartRefs.actions}:only-child) + ${terminalPartRefs.body} {
    padding-block-start: 0;
  }
  ${terminalPartRefs.line} {
    min-height: 22px;
    white-space: pre;
  }
  ${terminalPartRefs.root}[data-output-wrap="true"] ${terminalPartRefs.line},
  ${terminalPartRefs.root}[data-output-wrap="true"] ${terminalPartRefs.fold} {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
  }
  ${terminalPartRefs.fold}[hidden] {
    display: none;
  }
  ${terminalPartRefs.fold} {
    white-space: pre;
  }
  ${terminalPartRefs.fold}:not([open]) [data-fold-open], ${terminalPartRefs.fold}[open] [data-fold-closed] {
    display: none;
  }
  ${terminalPartRefs.feedback} {
    display: block;
    padding: 4px 14px;
    font: ${uiTokens.type.caption} / ${uiTokens.type.line.caption} ${uiTokens.type.sans};
  }
  ${terminalPartRefs.feedback}:empty {
    display: none;
  }
  ${terminalPartRefs.actions}:focus-visible, ${terminalPartRefs.toggle}:focus-visible, ${terminalPartRefs.body}:focus-visible {
    ${ui.focus.inset}
  }
  ${searchResultsPartRefs.path} {
    font-weight: ${uiTokens.type.weight.medium};
  }
  ${searchResultsPartRefs.root} ${terminalPartRefs.header} {
    align-items: center;
    font: ${uiTokens.type.label} / ${uiTokens.type.line.label} ${uiTokens.type.sans};
    color: ${uiTokens.ink.secondary};
  }
  ${searchResultsPartRefs.root} ${terminalPartRefs.title} {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  ${searchResultsPartRefs.root} ${terminalPartRefs.body} {
    padding: 8px 14px 12px 0;
    font: ${uiTokens.type.code} / ${uiTokens.type.line.code} ${uiTokens.type.mono};
  }
  ${searchResultsPartRefs.root} ${terminalPartRefs.line} {
    padding-inline-start: 14px;
  }
  ${searchResultsPartRefs.path}:is(summary) {
    cursor: pointer;
  }
  ${searchResultsPartRefs.number} {
    color: ${uiTokens.ink.tertiary};
  }
  ${terminalPartRefs.root}[data-terminal-body] {
    background: ${uiTokens.terminal.surface};
    color: ${uiTokens.terminal.ink};
  }
  ${terminalPartRefs.root}[data-terminal-body] :is(${terminalPartRefs.actions}, ${terminalPartRefs.toggle}) {
    color: ${uiTokens.terminal.muted};
  }
  ${terminalPartRefs.root}[data-terminal-body] :is(${terminalPartRefs.actions}, ${terminalPartRefs.toggle}, ${terminalPartRefs.body}):focus-visible {
    outline-color: ${uiTokens.terminal.focus};
  }
  ${terminalPartRefs.status}[data-status="error"] {
    color: ${uiTokens.terminal.danger};
    background: color-mix(in srgb, ${uiTokens.terminal.danger} 10%, transparent);
  }
  ${terminalPartRefs.status}[data-status="error"] > ${statusDotPartRefs.root} {
    background: currentColor;
  }
  ${terminalPartRefs.runState} ${statusDotPartRefs.root}[data-status="success"] {
    background: ${uiTokens.terminal.success};
  }
  ${terminalPartRefs.runState} ${statusDotPartRefs.root}[data-status="warning"] {
    background: ${uiTokens.terminal.warning};
  }
  ${terminalPartRefs.command} {
    color: ${uiTokens.terminal.command};
    margin: 0;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: pre;
    font: ${uiTokens.type.code} / ${uiTokens.type.line.body} ${uiTokens.type.mono};
  }
  ${terminalPartRefs.root}[data-terminal-body] ${terminalPartRefs.header} {
    width: auto;
    height: auto;
    padding-inline-start: 30px;
    max-height: 150px;
    overflow-y: auto;
    background: ${uiTokens.terminal.surface};
  }
  ${terminalPartRefs.root}[data-terminal-body] ${terminalPartRefs.header} > ${scrollAreaPartRefs.content} {
    display: flex;
    align-items: start;
    gap: 12px;
    width: 100%;
  }
  ${terminalPartRefs.root}[data-terminal-body] ${terminalPartRefs.title} > div {
    display: flex;
    align-items: flex-start;
    gap: 12px;
    min-width: 0;
  }
  ${terminalPartRefs.root}[data-terminal-body="true"] ${terminalPartRefs.header} {
    border-bottom: 1px solid ${uiTokens.terminal.divider};
  }
  ${terminalPartRefs.root}[data-terminal-body] ${terminalPartRefs.body} {
    padding-inline-start: 30px;
    max-height: var(--ui-terminal-output-max-height, none);
  }
  ${terminalPartRefs.root}[data-terminal-body="false"] ${terminalPartRefs.body} {
    display: none;
  }
  ${terminalPartRefs.prompt} {
    display: flex;
    flex-direction: column;
    min-width: 0;
    flex: 1;
  }
  ${terminalPartRefs.promptLine} {
    position: relative;
    display: flex;
    align-items: baseline;
    gap: 8px;
    min-width: 0;
    font: ${uiTokens.type.code} / ${uiTokens.type.line.body} ${uiTokens.type.mono};
  }
  ${terminalPartRefs.cwd} {
    flex: none;
    color: ${uiTokens.terminal.prompt};
  }
  ${terminalPartRefs.runState} {
    position: absolute;
    left: -22px;
    top: 50%;
    transform: translateY(-50%);
    display: flex;
  }
  ${terminalPartRefs.runStateLabel} {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  /* The finished-but-not-clean state is the shared badge; the prompt's own dot steps aside for it. */
  ${terminalPartRefs.prompt}:has(+ ${terminalPartRefs.status}) ${terminalPartRefs.runState} {
    display: none;
  }
  ${terminalPartRefs.span}[data-ansi-bold="true"] {
    font-weight: ${uiTokens.type.weight.semibold};
  }
  ${terminalPartRefs.span}:is([data-ansi-color="31"], [data-ansi-color="91"]) {
    color: ${uiTokens.terminal.danger};
  }
  ${terminalPartRefs.span}:is([data-ansi-color="32"], [data-ansi-color="92"]) {
    color: ${uiTokens.terminal.success};
  }
  ${terminalPartRefs.span}:is([data-ansi-color="33"], [data-ansi-color="93"]) {
    color: ${uiTokens.terminal.warning};
  }
  ${terminalPartRefs.span}:is([data-ansi-color="34"], [data-ansi-color="94"], [data-ansi-color="36"], [data-ansi-color="96"]) {
    color: ${uiTokens.terminal.info};
  }
  ${terminalPartRefs.span}:is([data-ansi-color="35"], [data-ansi-color="95"]) {
    color: ${uiTokens.terminal.reference};
  }
  ${terminalPartRefs.span}[data-ansi-color="90"] {
    color: ${uiTokens.terminal.muted};
  }

  ${terminalPartRefs.root}:is([data-host-edge="shared"], [data-host-edge="bleed-inline"]) {
    border: 0;
    border-radius: 0;
    box-shadow: none;
  }
  ${terminalPartRefs.root}[data-host-edge="bleed-inline"] {
    margin-inline: calc(-1 * var(--host-inset-inline, ${uiTokens.space.panel}));
  }
  ${terminalPartRefs.root}[data-host-edge="bleed-inline"] :is(${terminalPartRefs.header}, ${terminalPartRefs.body}, ${terminalPartRefs.feedback}) {
    padding-inline: var(--host-inset-inline, ${uiTokens.space.panel});
  }

  @media (pointer: coarse) {
    ${terminalPartRefs.actions}[data-slot],
    ${terminalPartRefs.toggle}[data-slot] {
      min-width: 44px;
      min-height: 44px;
      padding: 0 6px;
    }
  }

  /* Native summaries draw the same rotating chevron as Collapsible. */
  :where(${terminalPartRefs.toggle}) {
    display: flex;
    align-items: center;
    gap: 6px;
    list-style: none;
  }
  :where(${terminalPartRefs.toggle})::-webkit-details-marker {
    display: none;
  }
  :where(${terminalPartRefs.toggle})::before {
    content: "";
    flex: none;
    width: 14px;
    height: 14px;
    background: currentColor;
    mask: ${uiTokens.glyph.chevron} center / 14px 14px no-repeat;
    transition: transform ${uiTokens.motion.settle} ${uiTokens.motion.ease};
  }
  :where(details[open] > ${terminalPartRefs.toggle})::before {
    transform: rotate(90deg);
  }
  @media (prefers-reduced-motion: reduce) {
    :where(${terminalPartRefs.toggle})::before {
      transition: none;
    }
  }
`;
