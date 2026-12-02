import { defineOptions } from "meowcss";

export const sidebarContentOptions = defineOptions("sidebar-content", {
  /**
   * list: rows with icon, label, badge and meta. rail: a narrow column of icon targets, the label
   * kept only as the accessible name. bar: a tab bar, each item an icon over a short caption,
   * sharing one row that scrolls sideways when it overflows. Rail and bar hide badge, meta,
   * description and group titles; give every item an icon and, for bar, a short label.
   */
  layout: ["list", "rail", "bar"],
});
