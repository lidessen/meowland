import { defineOptions } from "meowcss";

export const cardContentOptions = defineOptions("card-content", {
  /** A direct Table can share the padded card's frame and reach both inline edges. */
  paint: ["contained", "flush-inline"],
});
