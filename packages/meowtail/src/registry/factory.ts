import type { RuntimePlugin } from "meowjsx";
import { createStylePropsPlugin } from "meowcss/meowjsx";

/** Applies style options to self-describing components. */
export function createMeowtail(): RuntimePlugin {
  return { ...createStylePropsPlugin(), name: "meowtail" };
}
