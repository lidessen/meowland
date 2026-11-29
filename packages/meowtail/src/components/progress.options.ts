import { defineOptions } from "meowcss";

export const progressOptions = defineOptions("progress", {
  /** bar: a thin track. ring: a 56px ring that shows its value in the middle. */
  shape: ["bar", "ring"],
  /** accent: ordinary progress. warning and danger: an amount close to or past a limit. */
  tone: ["accent", "warning", "danger"],
});
