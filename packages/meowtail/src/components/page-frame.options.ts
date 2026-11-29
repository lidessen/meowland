import { defineOptions } from "meowcss";

export const pageFrameOptions = defineOptions("page-frame", {
  variant: ["page", "workspace", "inset"],
  scrollOwner: ["content", "layout"],
});
