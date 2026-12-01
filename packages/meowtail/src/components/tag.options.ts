import { defineOptions } from "meowcss";

export const tagOptions = defineOptions("tag", {
  /**
   * neutral: plain fact. accent: the current/default one. warning, success and danger: a soft
   * tint of the status, for a fact that needs the reader or leans good or bad, such as a top
   * priority, a passing check or a failure.
   */
  tone: ["neutral", "accent", "warning", "success", "danger"],
  /** Use mono for a monospace file path, identifier or version. */
  variant: ["default", "mono"],
});
