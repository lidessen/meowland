import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { Form } from "../../components/form";
const form = parts<typeof Form>("form");
export const formStyles = css`
  /* Fields, then the outcome, then the grouped actions: each a section step apart. The body is
     transparent to layout, so FormActions sorts last wherever it sits among the fields. */
  ${form.root} {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: ${uiTokens.space.section};
    min-width: 0;
  }
  ${form.body} {
    display: contents;
  }
  ${form.error} {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    min-width: 0;
    order: 1;
  }
  ${form.status} {
    order: 1;
    min-width: 0;
    margin: 0;
    color: ${uiTokens.ink.secondary};
    font: ${uiTokens.type.caption} / ${uiTokens.type.line.caption} ${uiTokens.type.sans};
    overflow-wrap: anywhere;
  }
  ${form.actions} {
    order: 2;
    min-width: 0;
    padding-top: ${uiTokens.space.section};
    border-top: ${uiTokens.line.width} solid ${uiTokens.line.divider};
  }
  ${form.error}:is([hidden]:not([hidden="until-found"]), :empty),
  ${form.status}:is([hidden]:not([hidden="until-found"]), :empty) {
    display: none;
  }
  ${form.root}[aria-busy="true"] {
    cursor: progress;
  }
`;
