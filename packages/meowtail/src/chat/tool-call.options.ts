import { defineOptions } from "meowcss";

export const chatToolCallOptions = defineOptions("chat-tool-call", {
  /**
   * auto: the header wraps its facts onto readable lines in a narrow host. row: one line at any
   * width, for a run timeline: the state glyph leads, the target truncates, the duration ends the
   * row and the state word is kept for assistive technology only.
   */
  density: ["auto", "row"],
});
