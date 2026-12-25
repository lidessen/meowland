import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Field } from "../../components/field";
const fieldPartRefs = parts<typeof Field>("field");
export const fieldStyles = css`
  :where(${fieldPartRefs.root}) {
    box-sizing: border-box;
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.leading} ${uiTokens.type.sans};
  }
  ${fieldPartRefs.root} {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    min-width: 0;
    /* Tighten intra-field rhythm so label, help, control and error read as one group. */
    row-gap: 4px;
  }
  ${fieldPartRefs.label} {
    color: ${uiTokens.ink.primary};
    font-weight: ${uiTokens.type.weight.medium};
    line-height: ${uiTokens.type.line.body};
    overflow-wrap: anywhere;
  }
  :where(${fieldPartRefs.description}, ${fieldPartRefs.error}) {
    margin: 0;
    min-width: 0;
    max-width: ${uiTokens.layout.measure};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
    overflow-wrap: anywhere;
  }
  ${fieldPartRefs.description} {
    color: ${uiTokens.ink.secondary};
  }
  ${fieldPartRefs.error} {
    color: ${uiTokens.status.danger};
    font-weight: ${uiTokens.type.weight.medium};
    padding-inline-start: ${uiTokens.space.group};
    border-inline-start: 2px solid currentColor;
  }
  :where(${fieldPartRefs.description}, ${fieldPartRefs.error}):is(
  [hidden]:not([hidden="until-found"]),
  :empty
  ) {
    display: none;
  }
  ${fieldPartRefs.control} {
    min-width: 0;
  }
  /* Keep label and wrapped help text paired closely, with a small step before the control. */
  :where(${fieldPartRefs.description}:not([hidden], :empty)) + ${fieldPartRefs.control} {
    margin-top: 4px;
  }
`;
