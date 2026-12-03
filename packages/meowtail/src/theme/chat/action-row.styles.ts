import { parts } from "meowcss/meowjsx";
import { fitRules } from "../shared/action-row.styles";
import { selectorForPart } from "../selectors";
import type { Question } from "../../chat/question";
const questionPartRefs = parts<typeof Question>("question");

/** A chat question's actions fit the same way. */
export const chatActionRowStyles = /* @__PURE__ */ fitRules(
  `:where(${selectorForPart(questionPartRefs.actions)})`,
);
