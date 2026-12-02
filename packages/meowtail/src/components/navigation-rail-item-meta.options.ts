import { defineOptions } from "meowcss";

export const navigationRailItemMetaOptions = defineOptions("navigation-rail-item-meta", {
  /** accent: an activity in progress; neutral metadata stays quiet. */
  tone: ["neutral", "accent"],
});
