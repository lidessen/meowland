import { defineOptions } from "meowcss";

export const buttonOptions = defineOptions("button", {
  variant: ["solid", "soft", "outline", "quiet"],
  tone: ["neutral", "accent", "danger"],
  size: ["small", "default", "large"],
});
