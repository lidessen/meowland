import { composePartRef, type PartDescriptor, type Props } from "meowjsx";
import { attachPartAttributes } from "./part-attributes";

/** Preserve the native Dialog behavior while projecting the preset's semantic part. */
export function projectDialogPart(
  bindings: Props,
  part: PartDescriptor,
  ref?: Props["ref"],
): Props {
  return attachPartAttributes({ ...bindings, ref: [bindings.ref, composePartRef(part), ref] });
}
