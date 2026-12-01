import { defineOptions } from "meowcss";

export const badgeOptions = defineOptions("badge", {
  variant: ["soft", "outline", "solid", "quiet"],
  tone: ["neutral", "accent", "success", "warning", "danger"],
  size: ["small", "default"],
});
