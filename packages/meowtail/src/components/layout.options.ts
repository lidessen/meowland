import { defineOptions } from "meowcss";

export const layoutOptions = defineOptions("layout", {
  gap: ["none", "group", "section", "panel"],
  rowGap: ["auto", "none", "group", "section", "panel"],
  columnGap: ["auto", "none", "group", "section", "panel"],
});
