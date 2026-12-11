import { defineOptions } from "meowcss";

export const calloutOptions = defineOptions("callout", {
  /** Live visual tone. The default is note. */
  tone: ["note", "tip", "warning", "danger"],
});
