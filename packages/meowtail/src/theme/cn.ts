import { clsx, type ClassValue as ClsxValue } from "clsx";
import { twMerge } from "tailwind-merge";

/** What `cn` takes: anything `clsx` takes, plus theme class values such as `ui.card`. */
export type CnInput = ClsxValue | { readonly className: string } | readonly CnInput[];

const unwrap = (value: CnInput): ClsxValue => {
  if (Array.isArray(value)) return value.map(unwrap);
  if (value && typeof value === "object" && "className" in value) {
    const name = (value as { className: unknown }).className;
    if (typeof name === "string") return name;
  }
  return value as ClsxValue;
};

/**
 * Joins class names the shadcn way: `clsx` conditionals, then `tailwind-merge`, so a later
 * utility replaces a conflicting earlier one (`cn("p-2", "p-4")` is `"p-4"`). Theme class
 * values join by their class name. It returns a plain string.
 */
export function cn(...inputs: CnInput[]): string {
  return twMerge(clsx(inputs.map(unwrap)));
}
