import { defineOptions } from "meowcss";

export const navListOptions = defineOptions("nav-list", {
  /**
   * list: rows with icon, label, badge and meta. rail: a narrow column of icons. bar: one
   * horizontal, scrollable row of icons. Rail and bar keep each label as the item's accessible
   * name and hide badge, meta and description; give every item an icon.
   */
  layout: ["list", "rail", "bar"],
});
