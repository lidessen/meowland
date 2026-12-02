import { defineOptions } from "meowcss";

export const sourcesOptions = defineOptions("sources", {
  /**
   * list: an open ordered list of sources with an optional answer above it. disclosure: a
   * collapsed "Sources · n" row that opens the links; it renders nothing without a safe link.
   */
  variant: ["list", "disclosure"],
});
