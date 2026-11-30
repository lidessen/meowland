import { createTailwindScanner } from "meowcss/web";
import { resolveTailwindClass } from "../theme/tailwind";

export function createTailwind(options?: { onUnknownClass?: "ignore" | "warn" | "throw" }) {
  return createTailwindScanner({ resolve: resolveTailwindClass, ...options });
}
