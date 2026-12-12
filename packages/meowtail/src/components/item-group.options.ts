import { defineOptions } from "meowcss";

export const itemGroupOptions = defineOptions("item-group", {
  /** Continuous rows share dividers. Inset rows keep a gutter around their highlights. */
  variant: ["continuous", "inset"],
});
