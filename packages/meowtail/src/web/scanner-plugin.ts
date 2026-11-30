import { createMeowCssScanner } from "meowcss/web";
import { resolveMeowUtility } from "../theme/tailwind";

export function createMeowUtilityScanner(options?: {
  onUnknownClass?: "ignore" | "warn" | "throw";
}) {
  return createMeowCssScanner({ resolve: resolveMeowUtility, ...options });
}
