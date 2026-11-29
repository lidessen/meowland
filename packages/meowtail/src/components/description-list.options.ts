import { defineOptions } from "meowcss";

export const descriptionListOptions = defineOptions("description-list", {
  /**
   * auto: a label column that stacks term over value below 28rem. properties: a compact side-panel
   * list that keeps the term beside its value at any width.
   */
  layout: ["auto", "properties"],
});
