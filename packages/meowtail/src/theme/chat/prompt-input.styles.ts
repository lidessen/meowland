import type { Button } from "../../components/button";
import { buttonOptions } from "../../components/button.options";
import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { chatTokens } from "./tokens";
import type { Attachments } from "../../chat/attachments";
import type { PromptInput } from "../../chat/prompt-input";
import type { ChatFrame } from "../../chat/frame";
import type { Select } from "../../components/select";
import type { NativeSelect } from "../../components/native-select";
import { promptInputOptions } from "../../chat/prompt-input.options";
import { ui } from "../utilities";
const buttonPartRefs = parts<typeof Button>("button");
const attachmentsPartRefs = parts<typeof Attachments>("attachments");
const promptInputPartRefs = parts<typeof PromptInput>("prompt-input");
const chatFramePartRefs = parts<typeof ChatFrame>("chat-frame");
const choiceSelectPartRefs = parts<typeof Select>("select");
const selectPartRefs = parts<typeof NativeSelect>("native-select");
export const promptInputStyles = css`
  /* Trailing choices wrap onto another line instead of shrinking under their neighbors: a host
  with several choices (project, runner, model, a menu) never paints one over another or over send.
  A long choice value still ends in an ellipsis inside its own trigger. */
  ${promptInputPartRefs.trailing} {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: flex-end;
    gap: 2px 4px;
    margin-inline-start: auto;
    min-width: 0;
    max-width: 100%;
  }

  ${promptInputPartRefs.trailing} > * {
    flex: none;
    max-width: 100%;
  }

  ${promptInputPartRefs.trailing} ${choiceSelectPartRefs.trigger} {
    max-width: 240px;
  }

  ${promptInputPartRefs.trailing} ${choiceSelectPartRefs.trigger} {
    min-height: 28px;
    border: 0;
    border-radius: ${uiTokens.radius.md};
    background: transparent;
    box-shadow: none;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
    line-height: ${uiTokens.type.line.label};
  }

  ${promptInputPartRefs.trailing} ${choiceSelectPartRefs.trigger}:hover:not(:disabled) {
    background: ${uiTokens.state.hover};
    color: ${uiTokens.ink.primary};
  }
  /* Open, the quiet trigger holds the active overlay that anchors its menu. */
  ${promptInputPartRefs.trailing} ${choiceSelectPartRefs.trigger}[aria-expanded="true"]:not(:disabled) {
    background: ${uiTokens.state.active};
    color: ${uiTokens.ink.primary};
  }

  ${promptInputPartRefs.trailing} ${choiceSelectPartRefs.groupLabel}:not(:first-child) {
    border: 0;
    margin-top: 0;
  }

  ${promptInputPartRefs.trailing} ${choiceSelectPartRefs.item} {
    padding: 6px;
    font-size: ${uiTokens.type.body};
    line-height: ${uiTokens.type.line.body};
  }

  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="hero"] ${promptInputPartRefs.input} {
    min-height: 52px;
  }

  ${promptInputPartRefs.actions} ${selectPartRefs.root} {
    width: auto;
    max-width: min(220px, 55%);
    height: 28px;
    min-height: 28px;
    padding: 0 20px 0 8px;
    border: 0;
    border-radius: ${uiTokens.radius.md};
    background-color: transparent;
    background-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='12' viewBox='0 0 12 12' fill='none'%3E%3Cpath d='M3 4.5L6 7.5L9 4.5' stroke='%2381858C' stroke-width='1.5' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
    background-repeat: no-repeat;
    background-position: right 4px center;
    background-size: 12px 12px;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
    line-height: ${uiTokens.type.line.label};
    font-weight: ${uiTokens.type.weight.medium};
    cursor: pointer;
  }

  ${promptInputPartRefs.actions} ${selectPartRefs.root}:hover:not(:disabled) {
    background-color: ${uiTokens.state.hover};
  }

  /* The form groups the writing surface and its external supporting instructions. */
  /* The composer is the container its narrow layouts query. */
  ${promptInputPartRefs.root} {
    position: relative;
    container: prompt-input / inline-size;
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 6px;
    min-width: 0;
    padding: 0;
    border: 0;
    background: transparent;
    box-shadow: none;
  }

  ${promptInputPartRefs.surface} {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: 12px;
    min-width: 0;
    padding: 8px 0 0;
    border: 0;
    background: ${uiTokens.surface.fill};
    box-shadow: 0 0 0 ${uiTokens.line.width} ${uiTokens.line.edge};
    transition: box-shadow ${uiTokens.motion.response} ${uiTokens.motion.ease};
    border-radius: ${uiTokens.radius.xxl};
  }

  /* The frame owns its direct writing surface; a footer or card owns its own inset. */
  ${chatFramePartRefs.root} > ${promptInputPartRefs.root} {
    flex: 0 0 auto;
    box-sizing: border-box;
    width: calc(100% - 2 * ${chatTokens.readingInset});
    max-width: calc(${chatTokens.listMaxWidth} + 32px);
    margin: ${uiTokens.space.section} auto max(${uiTokens.space.section}, env(safe-area-inset-bottom));
  }

  ${promptInputPartRefs.field} {
    display: contents;
  }

  ${promptInputPartRefs.attachments} {
    grid-row: 1;
    min-width: 0;
    padding: 2px 6px 0;
    margin-bottom: -6px;
  }

  /* Hosts may retain a hidden mount point while their attachment list is empty. */
  ${promptInputPartRefs.attachments}:empty,
  ${promptInputPartRefs.attachments}:has(> [hidden]:only-child) {
    display: none;
  }

  ${promptInputPartRefs.surface}:has(> ${promptInputPartRefs.attachments}:not(:empty)):not(
  :has(> ${promptInputPartRefs.attachments} > [hidden]:only-child)
  )
  ${promptInputPartRefs.input} {
    grid-row: 2;
  }

  ${promptInputPartRefs.surface}:has(> ${promptInputPartRefs.attachments}:not(:empty)):not(
  :has(> ${promptInputPartRefs.attachments} > [hidden]:only-child)
  )
  ${promptInputPartRefs.actions} {
    grid-row: 3;
  }

  ${promptInputPartRefs.attachments} ${attachmentsPartRefs.file} {
    min-height: 64px;
  }

  ${promptInputPartRefs.input} {
    color: ${uiTokens.ink.primary};
    font-family: ${uiTokens.type.sans};
    box-sizing: border-box;
    display: block;
    width: 100%;
    grid-row: 1;
    min-height: 36px;
    max-height: min(336px, 30svh);
    resize: none;
    padding: 4px 12px 0 14px;
    border: 0;
    border-radius: 0;
    outline: 0;
    background: transparent;
    font-size: var(${chatTokens.fontBody.name}, ${uiTokens.type.body});
    font-weight: ${uiTokens.type.weight.regular};
    line-height: ${chatTokens.leading};
    caret-color: ${uiTokens.state.focus};
  }

  /* Focus paint stays inside the surface when an embedding form clips overflow. */
  ${promptInputPartRefs.surface}:has(${promptInputPartRefs.input}:focus:not(:disabled)) {
    outline: 1px solid color-mix(in srgb, ${uiTokens.action.primary} 45%, transparent);
    outline-offset: -1px;
  }

  @media (hover: hover) {
    ${promptInputPartRefs.surface}:has(${promptInputPartRefs.input}:hover:not(:disabled):not(:focus)) {
      border-color: transparent;
    }
  }

  ${promptInputPartRefs.submit}:focus-visible {
    ${ui.focus.ring}
  }

  ${promptInputPartRefs.input}:focus-visible {
    outline: none;
  }

  ${promptInputPartRefs.surface}:has(${promptInputPartRefs.input}:focus-visible) {
    ${ui.focus.inset}
  }

  @supports (field-sizing: content) {
    ${promptInputPartRefs.input} {
      field-sizing: content;
    }
  }

  ${promptInputPartRefs.input}::placeholder {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.body};
  }

  ${promptInputPartRefs.input}:disabled {
    cursor: not-allowed;
    color: ${uiTokens.ink.tertiary};
  }

  ${promptInputPartRefs.surface}:has(${promptInputPartRefs.input}:disabled) {
    background: ${uiTokens.surface.fill};
    box-shadow: none;
  }

  ${promptInputPartRefs.hint} {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }

  ${promptInputPartRefs.actions} {
    grid-row: 2;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
    padding: 2px 8px 6px;
    min-height: 32px;
  }

  ${promptInputPartRefs.submit} {
    display: grid;
    place-items: center;
    margin-inline-start: auto;
    flex: none;
    font-family: ${uiTokens.type.sans};
    transition:
    background-color ${uiTokens.motion.response} ${uiTokens.motion.ease},
    box-shadow ${uiTokens.motion.settle} ${uiTokens.motion.ease};
    width: 34px;
    height: 34px;
    min-width: 34px;
    min-height: 34px;
    padding: 0;
    line-height: 1;
    border: 1px solid transparent;
    border-radius: ${uiTokens.radius.full};
    corner-shape: round;
    background: ${uiTokens.action.primary};
    color: ${uiTokens.action.onPrimary};
    transform: translateY(-2px);
    cursor: pointer;
    font-size: ${uiTokens.type.body};
    font-weight: ${uiTokens.type.weight.medium};
    box-shadow: none;
  }

  ${promptInputPartRefs.submit} svg {
    width: ${uiTokens.icon.large};
    height: ${uiTokens.icon.large};
  }

  /* A host's send content sits in the button as if it were the button's own children. */
  ${promptInputPartRefs.submitContent} {
    display: contents;
  }

  ${promptInputPartRefs.trailing} + ${promptInputPartRefs.submit} {
    margin-inline-start: 0;
  }

  ${promptInputPartRefs.actions} > ${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"] {
    width: 28px;
    height: 28px;
    min-width: 28px;
    min-height: 28px;
    border-radius: 50%;
    corner-shape: round;
    background: ${uiTokens.surface.fill};
    color: ${uiTokens.ink.primary};
  }

  ${promptInputPartRefs.submit}:hover:not(:disabled) {
    background: ${uiTokens.action.primaryHover};
  }

  ${promptInputPartRefs.submit}:disabled {
    cursor: not-allowed;
    border-color: transparent;
    opacity: 0.4;
    box-shadow: none;
  }

  @container prompt-input (max-width: 560px) {
    ${promptInputPartRefs.surface} {
      grid-template-columns: minmax(0, 1fr);
      padding: 8px 0 0;
    }

    ${promptInputPartRefs.hint} {
      font-size: ${uiTokens.type.caption};
    }
  }

  ${promptInputPartRefs.submit}:active:not(:disabled) {
    box-shadow: ${uiTokens.shadow.pressed};
    transition-duration: ${uiTokens.motion.instant};
  }

  /* A compact writing surface grows with the draft, not with an empty tools row.
  The inline row keeps the one-line text and the send action on the optical
  center: equal block padding around the 24px line, a symmetric action row, and
  no base-layout nudge on the submit button. */
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="inline"] > ${promptInputPartRefs.surface} {
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    padding: ${uiTokens.control.inset} ${uiTokens.space.section};
  }

  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="inline"] ${promptInputPartRefs.input} {
    grid-column: 1;
    grid-row: 1;
    min-height: 40px;
    padding-block: 8px;
  }

  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="inline"] ${promptInputPartRefs.actions} {
    grid-column: 2;
    grid-row: 1;
    flex-wrap: nowrap;
    padding-block: 4px;
  }

  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="inline"] ${promptInputPartRefs.submit} {
    transform: none;
  }

  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="inline"] ${promptInputPartRefs.attachments} {
    grid-column: 1 / -1;
  }

  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="inline"] > ${promptInputPartRefs.surface}:has(> ${promptInputPartRefs.attachments}:not(:empty)):not(
  :has(> ${promptInputPartRefs.attachments} > [hidden]:only-child)
  )
  :is(${promptInputPartRefs.input}, ${promptInputPartRefs.actions}) {
    grid-row: 2;
  }

  @media (pointer: coarse) {
    ${promptInputPartRefs.input} {
      font-size: max(${uiTokens.type.touchField}, ${uiTokens.type.body});
    }
  }

  @media (prefers-reduced-motion: reduce) {
    ${promptInputPartRefs.surface},
    ${promptInputPartRefs.input},
    ${promptInputPartRefs.submit} {
      transition: none;
    }
  }

  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] > ${promptInputPartRefs.surface} {
    position: relative;
    gap: 4px;
    padding: 12px 12px 10px;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
  }

  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.input} {
    padding: 2px 6px 6px;
  }

  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.actions} {
    gap: 6px;
    padding: 0;
    min-height: 34px;
  }

  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.actions} > ${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"] {
    width: 32px;
    height: 32px;
    min-width: 32px;
    min-height: 32px;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.lg};
    background: transparent;
    color: ${uiTokens.ink.secondary};
  }

  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.actions} > ${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"]:hover:not(:disabled) {
    background: ${uiTokens.state.hover};
    color: ${uiTokens.ink.primary};
  }

  /* The model and its supporting choices stay beside send, not stranded after attach. */
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.actions} > ${promptInputPartRefs.trailing} {
    margin-inline-start: auto;
    min-width: 0;
    max-width: 100%;
  }

  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.actions} > ${promptInputPartRefs.submit} {
    margin-inline-start: 0;
  }

  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.actions}:not(:has(> ${promptInputPartRefs.trailing})) > ${promptInputPartRefs.submit} {
    margin-inline-start: auto;
  }

  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.submit} {
    width: 34px;
    height: 34px;
    min-width: 34px;
    min-height: 34px;
    border-radius: ${uiTokens.radius.lg};
    background: ${uiTokens.action.primary};
    color: ${uiTokens.action.onPrimary};
    transform: none;
  }

  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.submit}:hover:not(:disabled) {
    background: ${uiTokens.action.primaryHover};
  }

  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.submit}:disabled {
    opacity: 0.35;
  }

  /* Supporting text is outside the writing surface and never joins its action grid. */
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] > ${promptInputPartRefs.hint},
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="inline"]:focus-within > ${promptInputPartRefs.hint} {
    position: static;
    min-width: 0;
    width: auto;
    height: auto;
    padding-inline: 18px;
    overflow: visible;
    clip-path: none;
    white-space: normal;
    overflow-wrap: anywhere;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
    pointer-events: auto;
  }

  /* The inline draft starts after the surface's section inset and the input's own 14px. */
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="inline"]:focus-within > ${promptInputPartRefs.hint} {
    padding-inline: calc(${uiTokens.space.section} + 14px);
  }

  /* A narrow composer writes on one row: attach, text, send. The model choice keeps a quiet row
     beneath. The composer's own width decides, not the viewport, so a composer in a side pane or an
     embedded preview keeps the layout its room allows. */
  @container prompt-input (max-width: 560px) {
    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] > ${promptInputPartRefs.surface} {
      display: grid;
      grid-template-columns: auto minmax(0, 1fr) auto;
      align-items: end;
      gap: 0 8px;
      padding: 6px;
      border-radius: ${chatTokens.composerRadius};
      }

    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.attachments} {
      grid-column: 1 / -1;
      grid-row: 1;
    }

    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.input} {
      grid-column: 2;
      grid-row: 2;
      min-height: 36px;
      padding: 6px 4px;
      font-size: ${uiTokens.type.touchField};
      line-height: ${uiTokens.type.line.reading};
    }

    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.actions} {
      display: contents;
    }

    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.actions} > ${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"] {
      grid-column: 1;
      grid-row: 2;
      width: 36px;
      height: 36px;
      min-width: 36px;
      min-height: 36px;
      border: 0;
      border-radius: 50%;
      background: ${uiTokens.surface.fill};
      color: ${uiTokens.ink.primary};
    }

    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.actions} > ${promptInputPartRefs.trailing} {
      grid-column: 2 / -1;
      grid-row: 3;
      margin-inline-start: 0;
      max-width: none;
      padding-top: 2px;
      justify-content: flex-start;
    }

    /* Any other action (a labeled button, a host control) cannot share the one writing row:
    it takes the quiet row beneath, so the text keeps its column. */
    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.actions} > :not(${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"], ${promptInputPartRefs.trailing}, ${promptInputPartRefs.submit}) {
      grid-column: 1 / -1;
      grid-row: 3;
      justify-self: start;
      margin-top: 2px;
    }

    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.actions}:has(> :not(${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"], ${promptInputPartRefs.trailing}, ${promptInputPartRefs.submit})) > ${promptInputPartRefs.trailing} {
      grid-row: 4;
    }

    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] > ${promptInputPartRefs.hint} {
      padding-inline: 12px;
    }

    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="stacked"] ${promptInputPartRefs.actions} > ${promptInputPartRefs.submit} {
      grid-column: 3;
      grid-row: 2;
      width: 36px;
      height: 36px;
      min-width: 36px;
      min-height: 36px;
      margin-inline-start: 0;
      border-radius: 50%;
    }

  }

  /* Explicit bare embedding removes only the writing surface chrome. The form
     and external supporting instructions keep their normal layout. */
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("surface")}="none"] > ${promptInputPartRefs.surface} {
    padding: 0;
    border: 0;
    border-radius: 0;
    background: transparent;
    box-shadow: none;
  }

  /* Bar: one rounded row (attach, text, trailing choices, send) that grows with the draft. */
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] > ${promptInputPartRefs.surface} {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 4px ${uiTokens.space.group};
    padding: 6px;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${chatTokens.composerRadius};
  }
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] ${promptInputPartRefs.attachments} {
    flex: 1 0 100%;
    order: 0;
    padding: 4px 4px ${uiTokens.space.group};
  }
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] ${promptInputPartRefs.input} {
    order: 2;
    flex: 1 1 120px;
    width: auto;
    min-width: 0;
    min-height: ${uiTokens.control.regular};
    padding: 6px 4px;
    line-height: ${uiTokens.type.line.reading};
  }
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] ${promptInputPartRefs.actions} {
    display: contents;
  }
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] ${promptInputPartRefs.actions} > ${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"],
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] ${promptInputPartRefs.trailing} ${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"] {
    width: ${uiTokens.control.regular};
    height: ${uiTokens.control.regular};
    min-width: ${uiTokens.control.regular};
    min-height: ${uiTokens.control.regular};
    border: 0;
    border-radius: 50%;
    corner-shape: round;
    background: transparent;
    color: ${uiTokens.ink.secondary};
  }
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] ${promptInputPartRefs.actions} > ${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"] {
    order: 1;
    flex: none;
  }
  @media (hover: hover) {
    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] ${promptInputPartRefs.actions} > ${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"]:hover:not(:disabled),
    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] ${promptInputPartRefs.trailing} ${buttonPartRefs.root}[${buttonOptions.attribute("size")}^="icon"]:hover:not(:disabled) {
      background: ${uiTokens.state.hover};
      color: ${uiTokens.ink.primary};
    }
  }
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] ${promptInputPartRefs.trailing} {
    order: 3;
    flex: 0 1 auto;
    display: flex;
    align-items: center;
    gap: 2px;
    min-width: 0;
    max-width: 280px;
    min-height: ${uiTokens.control.regular};
  }
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] ${promptInputPartRefs.submit} {
    order: 4;
    flex: none;
    width: ${uiTokens.control.regular};
    height: ${uiTokens.control.regular};
    min-width: ${uiTokens.control.regular};
    min-height: ${uiTokens.control.regular};
    margin: 0;
    border-radius: 50%;
    corner-shape: round;
    background: ${uiTokens.action.primary};
    color: ${uiTokens.action.onPrimary};
    transform: none;
  }
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] ${promptInputPartRefs.submit}:disabled {
    opacity: 0.35;
  }
  ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] > ${promptInputPartRefs.hint} {
    position: static;
    width: auto;
    height: auto;
    padding-inline: ${uiTokens.space.section};
    overflow: visible;
    clip-path: none;
    white-space: normal;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.caption};
  }
  @media (pointer: coarse) {
    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] ${promptInputPartRefs.trailing} {
      min-height: 44px;
    }
  }

  /* Give the draft a full row when trailing controls are present in a narrow container. */
  @container prompt-input (max-width: 480px) {
    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] > ${promptInputPartRefs.surface}:has(> ${promptInputPartRefs.actions} > ${promptInputPartRefs.trailing}:not(:empty)) {
      align-items: center;
      gap: 4px ${uiTokens.space.group};
      padding: 10px 10px 8px 12px;
      border-radius: ${uiTokens.radius.xl};
    }
    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] > ${promptInputPartRefs.surface}:has(> ${promptInputPartRefs.actions} > ${promptInputPartRefs.trailing}:not(:empty)) ${promptInputPartRefs.input} {
      order: 1;
      flex: 1 0 100%;
      padding: 2px 4px 4px;
      min-height: 36px;
    }
    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] > ${promptInputPartRefs.surface}:has(> ${promptInputPartRefs.actions} > ${promptInputPartRefs.trailing}:not(:empty)) ${promptInputPartRefs.trailing} {
      order: 3;
      flex: 1 1 auto;
      justify-content: flex-start;
      margin-inline-start: 0;
      max-width: none;
      min-height: 36px;
    }
    ${promptInputPartRefs.root}[${promptInputOptions.attribute("layout")}="bar"] > ${promptInputPartRefs.surface}:has(> ${promptInputPartRefs.actions} > ${promptInputPartRefs.trailing}:not(:empty)) ${promptInputPartRefs.submit} {
      order: 4;
      margin-inline-start: auto;
      width: 36px;
      height: 36px;
      min-width: 36px;
      min-height: 36px;
    }
  }

  /* Suggestions add no box of their own: the panel lives in the top layer, the announcement is
     read but not shown, and the root grid keeps its rows. */
  ${promptInputPartRefs.announcement} {
    position: absolute;
    width: 1px;
    height: 1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
  }
  ${promptInputPartRefs.suggestions} {
    width: var(--anchor-width);
    padding: 6px;
  }
  ${promptInputPartRefs.suggestionList} {
    display: grid;
    gap: 1px;
  }
  ${promptInputPartRefs.suggestionList}:empty {
    display: none;
  }
  ${promptInputPartRefs.suggestion} {
    box-sizing: border-box;
    display: flex;
    align-items: flex-start;
    gap: 8px;
    min-height: 32px;
    padding: 6px 10px;
    border-radius: ${uiTokens.radius.md};
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.line.bodyCompact} ${uiTokens.type.sans};
    cursor: pointer;
  }
  /* The active option is where the arrow keys are; it is painted like a focused menu item. */
  ${promptInputPartRefs.suggestion}[aria-selected="true"] {
    background: ${uiTokens.state.hover};
  }
  @media (hover: hover) {
    ${promptInputPartRefs.suggestion}:hover {
      background: ${uiTokens.state.hover};
    }
  }
  ${promptInputPartRefs.suggestion}[aria-disabled="true"] {
    color: ${uiTokens.ink.tertiary};
    cursor: not-allowed;
    background: none;
  }
  ${promptInputPartRefs.suggestionLeading} {
    display: inline-flex;
    align-items: center;
    flex: 0 0 auto;
    height: 1lh;
    color: ${uiTokens.ink.secondary};
  }
  ${promptInputPartRefs.suggestionCopy} {
    display: grid;
    flex: 1 1 auto;
    min-width: 0;
  }
  ${promptInputPartRefs.suggestionLabel} {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  ${promptInputPartRefs.suggestionDescription},
  ${promptInputPartRefs.suggestionMeta} {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.bodyCompact};
  }
  ${promptInputPartRefs.suggestionDescription} {
    overflow-wrap: anywhere;
  }
  ${promptInputPartRefs.suggestionMeta} {
    flex: 0 0 auto;
    font-family: ${uiTokens.type.mono};
  }
  ${promptInputPartRefs.suggestionDescription}[hidden],
  ${promptInputPartRefs.suggestionMeta}[hidden],
  ${promptInputPartRefs.suggestionStatus}[hidden] {
    display: none;
  }
  ${promptInputPartRefs.suggestionStatus} {
    margin: 0;
    padding: 6px 10px;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
  }
  @media (pointer: coarse) {
    ${promptInputPartRefs.suggestion} {
      min-height: 44px;
      align-items: center;
    }
  }
`;
