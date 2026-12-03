import { isPartDescriptor, partSlot, type PartDescriptor } from "meowjsx";
import { css as composeCSS, type CSSFragment as Fragment } from "../fragments";
import type { ClassValue } from "../class-values";
import type { Condition, TokenRef } from "../values";

export type CSSFragment = Fragment;

/** A composed element keeps one slot and may carry additional part identities. */
export function selectorForPart(part: PartDescriptor): string {
  const slot = JSON.stringify(partSlot(part));
  // A selector that names `:scope` is not prefixed with the scope root, and `@scope` still keeps
  // its subject inside the scoped subtree, so `:where(:scope,*)` matches the root and descendants.
  return `:where([data-slot=${slot}],[data-meowcss-part~=${slot}]):where(:scope,*)`;
}

/** CSS composition emits part selectors while leaving theme assembly registry-free. */
/* @__NO_SIDE_EFFECTS__ */
export function css(
  strings: TemplateStringsArray,
  ...values: (string | number | TokenRef | Condition | PartDescriptor | ClassValue | CSSFragment)[]
): CSSFragment {
  const rendered = values.map((value) => {
    if (isPartDescriptor(value)) {
      return selectorForPart(value);
    }
    return value;
  });
  return composeCSS(strings, ...rendered);
}
