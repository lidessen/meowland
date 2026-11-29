import { defineOptions } from "meowcss";

export const tagOptions = defineOptions("tag", {
  /**
   * neutral: plain fact. accent: the current/default one. warning: needs the reader (solid).
   * success and danger: a soft tint of the status, for a fact that leans good or bad, such as a
   * passing check or a top priority.
   */
  tone: ["neutral", "accent", "warning", "success", "danger"],
  /** label: short text. count: a small number. path: a checkable monospace fact. */
  kind: ["label", "count", "path"],
});
