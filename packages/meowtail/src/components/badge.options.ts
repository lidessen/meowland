import { defineOptions } from "meowcss";

export const badgeOptions = defineOptions("badge", {
  /** Use mono for a monospace file path, identifier or version. */
  variant: ["soft", "outline", "solid", "quiet", "mono"],
  /**
   * neutral: plain fact. accent: the current or default one. success, warning and danger: a soft
   * tint for a fact that leans good, needs the reader or is bad. A status goes through a status
   * carrier, not a toned Badge.
   */
  tone: ["neutral", "accent", "success", "warning", "danger"],
  size: ["small", "default"],
});
