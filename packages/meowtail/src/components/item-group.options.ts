import { defineOptions } from "meowcss";

export const itemGroupOptions = defineOptions("item-group", {
  /** Range joins adjacent selected rows inside the same inset gutter. */
  variant: ["continuous", "inset", "range"],
});
