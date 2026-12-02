import { defineOptions } from "meowcss";

export const promptInputOptions = defineOptions("prompt-input", {
  layout: ["stacked", "inline", "hero", "bar"],
  surface: ["default", "none"],
});
