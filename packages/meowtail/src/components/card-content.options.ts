import { defineOptions } from "meowcss";

export const cardContentOptions = defineOptions("card-content", {
  /** Consumers keep their frame, share the host's frame, or bleed to its inline edges. */
  edge: ["contained", "shared", "bleed-inline"],
});
