import { defineOptions } from "meowcss";

export const cardContentOptions = defineOptions("card-content", {
  /** A direct Table can keep its frame, share it within the padding or fill both inline edges. */
  paint: ["contained", "inset", "flush-inline"],
});
