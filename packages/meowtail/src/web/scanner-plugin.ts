import { createTailwindScanner } from "meowcss/web";
import { resolveMeowUtility } from "../theme/tailwind";

export function createTailwind(options?: { onUnknownClass?: "ignore" | "warn" | "throw" }) {
  return createTailwindScanner({ resolve: resolveMeowUtility, ...options });
}

export const createMeowUtilityScanner = createTailwind;
