import type { Button } from "../../components/button";
import { buttonOptions } from "../../components/button.options";
import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Question } from "../../chat/question";
import type { ActionRow } from "../../components/action-row";
import type { CardFooter } from "../../components/card-footer";
import type { DialogFooter } from "../../components/dialog";
import { actionRowOptions } from "../../components/action-row.options";
import { selectorForPart } from "../selectors";
const buttonPartRefs = parts<typeof Button>("button");
const actionRowPartRefs = parts<typeof ActionRow>("action-row");
const cardFooterPartRefs = parts<typeof CardFooter>("card-footer");
const questionPartRefs = parts<typeof Question>("question");
const dialogFooterPartRefs = parts<typeof DialogFooter>("dialog-footer");
/*
 * One rule for every row of actions: it stays on one line while it fits and stacks whole when
 * it does not (see observeActionRowFit). Stacked, each text action is a full-width line in DOM
 * order and icon actions stay together on one line, so the row never ends ragged or leaves an
 * action alone. Header action clusters and toolbars keep their own compact rules.
 */
const rows = `:where(${[
  selectorForPart(actionRowPartRefs.root),
  selectorForPart(cardFooterPartRefs.root),
  selectorForPart(dialogFooterPartRefs.root),
  selectorForPart(questionPartRefs.actions),
].join(", ")})`;
const row = actionRowPartRefs.root;

export const actionRowStyles = css`
  ${row} {
    display: flex;
    align-items: center;
    gap: ${uiTokens.space.group};
    min-width: 0;
  }
  ${row} {
    ${actionRowOptions.when({ align: "end" })} {
      justify-content: flex-end;
    }
  }
  ${rows} {
    flex-wrap: wrap;
  }
  /* The fit check lays the row out on one line at natural widths for one read. */
  ${rows}[data-measuring] {
    flex-wrap: nowrap;
  }
  ${rows}[data-measuring] > * {
    flex: none;
  }
  ${rows}[data-stacked] > * {
    flex: 1 0 100%;
    min-width: 0;
  }
  ${rows}[data-stacked] > :where(${`${selectorForPart(buttonPartRefs.root)}[${buttonOptions.attribute("size")}^="icon"]`}) {
    flex: none;
  }
`;
