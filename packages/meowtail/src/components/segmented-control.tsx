import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
import {
  RadioGroup,
  createRadioGroupController,
  RadioGroupItem,
  RadioGroupItemLabel,
  RadioGroupLabel,
  radioGroupPresentation,
  type RadioGroupProps,
  type RadioGroupController,
  type RadioGroupItemProps,
  type RadioGroupItemPartProps,
  type RadioGroupPartProps,
} from "./radio-group";

/** Reads and writes the selected value; a segmented control is a native radio group. */
export type SegmentedControlController = RadioGroupController;
export function createSegmentedControlController(): SegmentedControlController {
  return createRadioGroupController();
}
export interface SegmentedControlProps extends RadioGroupProps {
  label?: never;
  options?: never;
}
export type SegmentedControlItemProps = RadioGroupItemProps;
export type SegmentedControlLabelProps = RadioGroupPartProps;
export type SegmentedControlItemLabelProps = RadioGroupItemPartProps;
export interface SegmentedControlPartProps extends Props {
  render?: (props: Props) => Child;
}

const segmentedParts = createContext<Context<typeof SegmentedControl>["parts"] | null>(null);
function useParts() {
  const parts = useContext(segmentedParts);
  if (!parts) throw new Error("SegmentedControl parts require a SegmentedControl");
  return parts;
}

/**
 * Scrolls a focused pill that sits outside the track's visible span into view; a squeezed track
 * keeps pills at their label width, so keyboard and pointer focus must still reach every choice.
 */
function revealFocusedItem(list: HTMLElement): () => void {
  const reveal = (event: FocusEvent) => {
    const target = event.target;
    if (!(target instanceof HTMLElement)) return;
    // The native radio is absolutely positioned over its item wrapper, which is the pill to show.
    const item = target.offsetParent;
    if (!(item instanceof HTMLElement) || !list.contains(item)) return;
    const view = list.ownerDocument.defaultView;
    if (!view) return;
    const bounds = list.getBoundingClientRect();
    const box = item.getBoundingClientRect();
    const port = list.clientWidth;
    const edge = (value: string) => {
      const amount = Number.parseFloat(value) || 0;
      return value.endsWith("%") ? (amount / 100) * port : amount;
    };
    const style = view.getComputedStyle(list);
    const start = bounds.left + list.clientLeft + edge(style.scrollPaddingLeft);
    const end = bounds.left + list.clientWidth - edge(style.scrollPaddingRight);
    let delta = 0;
    if (box.left < start) delta = Math.max(box.left - start, Math.min(0, box.right - end));
    else if (box.right > end) delta = Math.min(box.right - end, Math.max(0, box.left - start));
    if (delta) list.scrollBy({ left: delta, top: 0, behavior: "instant" });
  };
  list.addEventListener("focusin", reveal);
  return () => list.removeEventListener("focusin", reveal);
}

/**
 * A compact native radio group; the host supplies its choices as parts.
 * @keyboardFrom RadioGroup
 * @dataAttributesFrom RadioGroup
 */
export function SegmentedControl(
  props: SegmentedControlProps,
  context: Context<typeof SegmentedControl>,
) {
  return (
    <segmentedParts.Provider value={context.parts}>
      <radioGroupPresentation.Provider value={context.parts}>
        <RadioGroup {...props} />
      </radioGroupPresentation.Provider>
    </segmentedParts.Provider>
  );
}
SegmentedControl.meta = {
  name: "segmented-control",
  parts: ["root", "label", "list", "item", "itemContent", "itemLabel", "itemDescription", "count"],
  agent: ["setValue"],
} as const;

/** The native group name. The default theme hides it visually. */
export function SegmentedControlLabel(props: SegmentedControlLabelProps) {
  return <RadioGroupLabel {...props} />;
}
/** A track holding the choices in reading order. */
export function SegmentedControlList({ render, ref, ...props }: SegmentedControlPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.list), revealFocusedItem, ref] };
  return render ? render(bindings) : <div {...bindings} />;
}
/** One selectable native radio with an author-supplied item label. */
export function SegmentedControlItem(props: SegmentedControlItemProps) {
  return <RadioGroupItem {...props} />;
}
export function SegmentedControlItemLabel(props: SegmentedControlItemLabelProps) {
  return <RadioGroupItemLabel {...props} />;
}
/** An optional count kept in the native radio's accessible label. */
export function SegmentedControlItemCount({
  children,
  render,
  ref,
  ...props
}: SegmentedControlPartProps) {
  const parts = useParts();
  const bindings: Props = {
    ...props,
    ref: [composePartRef(parts.count), ref],
    children: [" ", children],
  };
  return render ? render(bindings) : <span {...bindings} />;
}
