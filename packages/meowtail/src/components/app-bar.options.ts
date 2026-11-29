import { defineOptions } from "meowcss";

export const appBarOptions = defineOptions("app-bar", {
  /**
   * canvas: the bar paints the canvas and its own bottom edge. none: no fill and no edge, for a bar
   * whose container already draws the surface and the divider, such as an inset PageFrame header
   * placed in the panel.
   */
  surface: ["canvas", "none"],
});
