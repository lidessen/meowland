import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { selectorForPart } from "../selectors";

import type { Autocomplete } from "../../components/autocomplete";
import type { Combobox } from "../../components/combobox";
import type { Select } from "../../components/select";
import type { Input } from "../../components/input";
import type { NumberInput } from "../../components/number-input";
import type { SearchInput } from "../../components/search-input";
import type { NativeSelect } from "../../components/native-select";
import type { Textarea } from "../../components/textarea";
import type { TokenInput } from "../../components/token-input";
const autocompletePartRefs = parts<typeof Autocomplete>("autocomplete");
const comboboxPartRefs = parts<typeof Combobox>("combobox");
const choiceSelectPartRefs = parts<typeof Select>("select");
const inputPartRefs = parts<typeof Input>("input");
const numberInputPartRefs = parts<typeof NumberInput>("number-input");
const searchInputPartRefs = parts<typeof SearchInput>("search-input");
const selectPartRefs = parts<typeof NativeSelect>("native-select");
const textareaPartRefs = parts<typeof Textarea>("textarea");
const tokenInputPartRefs = parts<typeof TokenInput>("token-input");
/*
 * One surface for every place a reader types or picks a value. Each family
 * keeps its own layout in its own file; the resting box, the single-line
 * height and the hover, focus, invalid and disabled states live here, so two
 * fields side by side can never disagree about what "focused" looks like.
 * Every selector has zero specificity, so source order decides: rest, hover,
 * read-only, focus, invalid, disabled.
 */
const input = selectorForPart(inputPartRefs.root);
const textarea = selectorForPart(textareaPartRefs.root);
const select = selectorForPart(selectPartRefs.root);
const choice = selectorForPart(choiceSelectPartRefs.trigger);
const search = selectorForPart(searchInputPartRefs.root);
const number = selectorForPart(numberInputPartRefs.root);
const numberControl = selectorForPart(numberInputPartRefs.control);
const suggest = `:is(${selectorForPart(autocompletePartRefs.input)}, ${selectorForPart(comboboxPartRefs.input)}, ${selectorForPart(comboboxPartRefs.native)})`;
const tokens = selectorForPart(tokenInputPartRefs.control);

const surfaces = `:where(${input}, ${textarea}, ${select}, ${choice}, ${search}, ${number}, ${suggest}, ${tokens})`;
const multiLine = `:where(${textarea}, ${select}:is([multiple], [size]:not([size="0"]):not([size="1"])), ${tokens})`;
const singleLine = `:where(${input}, ${select}:not([multiple]):is(:not([size]), [size="0"], [size="1"]), ${choice}, ${search}, ${number}, ${suggest}, ${tokens})`;
/* Where focus lands: the element itself, or the wrapper around a bare control. */
const focused = `:where(${input}:focus-visible, ${textarea}:focus-visible, ${select}:focus-visible, ${choice}:focus-visible, ${choice}[aria-expanded="true"], ${search}:focus-within, ${number}:focus-within, ${suggest}:focus-visible, ${tokens}:has(> input:focus-visible))`;
const invalid = `:where(${input}[aria-invalid="true"], ${textarea}[aria-invalid="true"], ${select}[aria-invalid="true"], ${choice}[aria-invalid="true"], ${search}:has([aria-invalid="true"]), ${number}:has([aria-invalid="true"]), ${suggest}[aria-invalid="true"], ${tokens}:has(input[aria-invalid="true"]))`;
/* Read-only text stays at full contrast; only the surface steps back. */
const readOnly = `:where(${input}[readonly], ${textarea}[readonly], ${select}[data-readonly], ${choice}[data-readonly], ${search}:has([readonly]), ${number}:has([readonly]), ${suggest}[readonly])`;
const disabled = `:where(${input}:disabled, ${textarea}:disabled, ${select}:disabled, ${choice}:disabled, ${search}:has(:disabled), ${number}:has(${numberControl}:disabled), ${suggest}:disabled, ${tokens}:has(input:disabled))`;

export const fieldSurfaceStyles = css`
  ${surfaces} {
    box-sizing: border-box;
    min-width: 0;
    border: 1px solid ${uiTokens.line.control};
    border-radius: ${uiTokens.radius.field};
    color: ${uiTokens.ink.primary};
    background: ${uiTokens.surface.field};
    box-shadow: ${uiTokens.shadow.field};
    font: ${uiTokens.type.body} / ${uiTokens.type.line.body} ${uiTokens.type.sans};
    outline: none;
    transition:
      border-color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      box-shadow ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${singleLine} {
    min-height: ${uiTokens.control.regular};
  }
  /* A box that grows past one line cannot be a capsule: it takes the row shape. */
  ${multiLine} {
    border-radius: ${uiTokens.radius.row};
  }
  /* A finger gets the large target and 16px text on every field, so a search box and a picker in
     one row keep one height, and iOS Safari does not zoom the page when a field takes focus. */
  @media (pointer: coarse) {
    ${surfaces} {
      font-size: ${uiTokens.type.touchField};
    }
    ${singleLine} {
      min-height: ${uiTokens.control.large};
    }
  }

  @media (hover: hover) {
    :where(${surfaces}:hover) {
      border-color: ${uiTokens.line.controlHover};
    }
  }
  /* Read-only text sits on a fill; the fill replaces the control line. */
  ${readOnly} {
    border-color: transparent;
    background: ${uiTokens.surface.fill};
  }
  ${focused} {
    border-color: ${uiTokens.state.focus};
    box-shadow: 0 0 0 3px ${uiTokens.state.focusRing};
  }

  ${invalid} {
    border-color: ${uiTokens.status.danger};
  }
  /* Keep error attribution on the border and show focus with an offset thin outline
     instead of a shadow-only ring or a thick stacked border. */
  :where(${invalid}:where(:focus-visible, :focus-within, [aria-expanded="true"])) {
    box-shadow: none;
    outline: 1px solid ${uiTokens.state.focus};
    outline-offset: 2px;
  }
  ${disabled} {
    color: ${uiTokens.ink.tertiary};
    border-color: ${uiTokens.line.divider};
    background: ${uiTokens.surface.fill};
    box-shadow: none;
    outline: none;
    cursor: not-allowed;
  }
  @media (forced-colors: active) {
    ${focused} {
      outline: 2px solid Highlight;
      outline-offset: 1px;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${surfaces} {
      transition: none;
    }
  }
`;
