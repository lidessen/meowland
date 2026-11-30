import { composePartRef, type PartDescriptor, type Props } from "meowjsx";

/** Preserve the native Dialog behavior while projecting the preset's semantic part. */
export function projectDialogPart(
  bindings: Props,
  part: PartDescriptor,
  ref?: Props["ref"],
): Props {
  return { ...bindings, ref: [bindings.ref, composePartRef(part), ref] };
}
