import { defineOptions } from "meowcss";

export const itemOptions = defineOptions("item", {
  /** compact: a dense list row; the title and description keep one line each and the trailing
   *  slot sits on the title's line. */
  size: ["compact", "small", "medium"],
  variant: ["plain", "outline"],
});
