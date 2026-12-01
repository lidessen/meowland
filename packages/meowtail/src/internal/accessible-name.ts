import type { Props } from "meowjsx";
import { unwrap } from "meowjsx/signal";

const development =
  (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env?.NODE_ENV !==
  "production";

/**
 * Warns once per mount in development when a component with no visible name receives neither
 * `aria-label` nor `aria-labelledby`. Setup reads the value once; a Signal passed later is not
 * observed here.
 */
export function warnWithoutName(component: string, props: Props): void {
  if (development && !unwrap(props["aria-label"]) && !unwrap(props["aria-labelledby"]))
    console.warn(`${component} requires aria-label or aria-labelledby.`);
}
