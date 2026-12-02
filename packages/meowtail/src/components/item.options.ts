import { defineOptions } from "meowcss";

export const itemOptions = defineOptions("item", {
  size: ["small", "default"],
  /** compact: a dense list row; the title and description keep one line each and the trailing
   *  slot sits on the title's line. */
  density: ["default", "compact"],
  variant: ["plain", "outline"],
  /** accent: a row standing alone as a highlighted summary. */
  tone: ["neutral", "accent"],
});
