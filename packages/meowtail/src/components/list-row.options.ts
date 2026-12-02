import { defineOptions } from "meowcss";

export const listRowOptions = defineOptions("list-row", {
  /** accent: a row standing alone as a highlighted summary. */
  tone: ["neutral", "accent"],
});
