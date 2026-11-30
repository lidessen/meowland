import { defineOptions } from "meowcss";

export const metaRowOptions = defineOptions("meta-row", { align: ["start", "center"] });
export const metaRowProgressOptions = defineOptions("meta-row-progress", {
  tone: ["neutral", "accent"],
});
