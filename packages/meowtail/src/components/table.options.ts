import { tokenRef } from "meowcss";

/** The selection track counts toward both layout and the scrollable minimum. */
export const selectColumnWidth = 44;

/** Sum of the column widths, so a narrow container scrolls instead of crushing a column. */
export const tableMinWidth = tokenRef("table", "min-width");
