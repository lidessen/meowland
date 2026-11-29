import { defineOptions } from "meowcss";

export const pageFrameOptions = defineOptions("page-frame", {
  variant: ["page", "workspace", "inset"],
  scrollOwner: ["content", "layout"],
  /**
   * Inset only. canvas: the header sits on the canvas above the panel. panel: the header is the
   * top of the panel, divided from the body by a hairline.
   */
  headerPlacement: ["canvas", "panel"],
  /** Inset only. none: the body content meets the panel edge. panel: the panel pads its content. */
  bodyInset: ["none", "panel"],
});
