import { defineOptions } from "meowcss";

export const statOptions = defineOptions("stat", {
  /** default: a headline figure. compact: a figure in a summary strip, at title size. */
  density: ["default", "compact"],
});
