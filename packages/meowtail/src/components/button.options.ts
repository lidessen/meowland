import { defineOptions } from "meowcss";

export const buttonOptions = defineOptions("button", {
  variant: ["solid", "soft", "outline", "quiet"],
  tone: ["neutral", "accent", "danger"],
  /** The control ladder; the `icon` sizes are square and need an accessible name. */
  size: ["small", "default", "large", "icon", "icon-small", "icon-large"],
});
