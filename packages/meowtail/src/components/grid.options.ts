import { defineOptions, tokenRef } from "meowcss";

export const gridOptions = defineOptions("grid", {
  gap: ["none", "group", "section", "panel"],
  rowGap: ["auto", "none", "group", "section", "panel"],
  columnGap: ["auto", "none", "group", "section", "panel"],
  minColumnWidth: ["compact", "normal", "wide"],
});

export const gridMinColumn = tokenRef("grid", "minColumn");
