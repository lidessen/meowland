import { defineOptions } from "meowcss";

export const resourceCardOptions = defineOptions("resource-card", {
  /** muted: something present but not running, with a dashed outline and quieter text. */
  variant: ["default", "muted"],
});
