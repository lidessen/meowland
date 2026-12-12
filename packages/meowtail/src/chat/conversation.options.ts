import { defineOptions } from "meowcss";

export const conversationOptions = defineOptions("conversation", {
  /** Reserve space below the viewport when the action must never cover a message. */
  latestPlacement: ["overlay", "below"],
});
