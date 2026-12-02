import { defineOptions } from "meowcss";

export const sectionOptions = defineOptions("section", {
  /** plain: a bare region. card: the region sits on a Card surface. */
  variant: ["plain", "card"],
});
