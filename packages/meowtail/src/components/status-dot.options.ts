import { defineOptions } from "meowcss";

export const statusDotOptions = defineOptions("status-dot", {
  /**
   * processing: accent pulse, happening now. success: connected/enabled/complete (solid).
   * returned: hollow success, an execution came back but the goal is not confirmed complete.
   * warning: waiting for you. danger: failed or unreadable. unknown: hollow, not verified.
   * idle: a known, quiet standby (solid gray), distinct from an unverified state.
   */
  state: ["processing", "success", "returned", "warning", "danger", "unknown", "idle"],
  /**
   * dot: a small colored mark. glyph: a 14px shape that reads without color: a spinning ring for
   * processing, a check for success, a ringed check for returned, a bar for warning, a cross for
   * danger, a dashed ring for idle and a hollow ring for unknown. Use glyphs where rows of mixed
   * states are scanned, such as task and run lists.
   */
  appearance: ["dot", "glyph"],
});
