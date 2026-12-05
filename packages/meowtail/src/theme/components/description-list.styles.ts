import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { DescriptionItem, DescriptionList } from "../../components/description-list";
import { descriptionListOptions } from "../../components/description-list.options";
const descriptionListPartRefs = parts<typeof DescriptionList>("description-list");
const descriptionItemPartRefs = parts<typeof DescriptionItem>("description-item");
const list = descriptionListPartRefs.root;
const item = (part: keyof typeof descriptionItemPartRefs) => descriptionItemPartRefs[part];

export const descriptionListStyles = css`
  ${list} {
    display: grid;
    grid-template-columns: fit-content(35%) minmax(0, 1fr);
    column-gap: ${uiTokens.space.section};
    row-gap: ${uiTokens.space.group};
    min-width: 0;
    margin: 0;
    container: meowui-description-list / inline-size;
    font: ${uiTokens.type.body} / ${uiTokens.type.leading} ${uiTokens.type.sans};
    color: ${uiTokens.ink.primary};
  }
  ${item("root")} {
    display: grid;
    grid-column: 1 / -1;
    grid-template-columns: subgrid;
    align-items: baseline;
    min-width: 0;
  }
  ${item("term")}, ${item("value")} {
    min-width: 0;
    margin: 0;
    overflow-wrap: anywhere;
  }
  ${item("term")} {
    color: ${uiTokens.ink.secondary};
  }
  /* Narrow, each term sits directly over its value as a caption, so a pair reads as one unit and
     the list's row gap alone separates the pairs. */
  @container meowui-description-list (max-width: 28rem) {
    ${item("root")} {
      grid-template-columns: minmax(0, 1fr);
      row-gap: 0;
    }
    ${item("term")} {
      font-size: ${uiTokens.type.caption};
      line-height: ${uiTokens.type.line.caption};
    }
  }
  /* Properties: a side panel's facts. The term column keeps its width and the pairs never stack,
     even in a narrow panel; values center on their row so chips and marks line up. */
  ${list}[${descriptionListOptions.attribute("layout")}="properties"] {
    display: flex;
    flex-direction: column;
    gap: 6px;
  }
  ${list}[${descriptionListOptions.attribute("layout")}="properties"] ${item("root")} {
    display: flex;
    align-items: center;
    gap: ${uiTokens.space.section};
    min-height: 24px;
    min-width: 0;
  }
  ${list}[${descriptionListOptions.attribute("layout")}="properties"] ${item("term")} {
    flex: 0 0 72px;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
  }
  ${list}[${descriptionListOptions.attribute("layout")}="properties"] ${item("value")} {
    flex: 1 1 0;
    min-width: 0;
  }
`;
