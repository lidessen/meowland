import { defineOptions } from "meowcss";

export const pageOptions = defineOptions("page", {
  /**
   * Block-axis alignment of the page column. `start` stacks it at the top of the space. `center`
   * fills the available block size and centers the column in it, for a page with one focused task.
   */
  align: ["start", "center"],
});
