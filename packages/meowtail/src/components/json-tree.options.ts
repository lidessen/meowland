import { defineOptions } from "meowcss";

export const jsonTreeOptions = defineOptions("json-tree", {
  /**
   * tree: the value as an expandable tree. disclosure: the same tree behind a native disclosure
   * with a title, closed until opened; text and payload values are parsed on first expansion.
   */
  variant: ["tree", "disclosure"],
});
