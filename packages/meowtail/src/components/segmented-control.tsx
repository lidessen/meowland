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
  parts: [
    "root",
    "label",
    "options",
    "item",
    "itemContent",
    "itemLabel",
    "itemDescription",
    "count",
  ],
  agent: ["setValue"],
} as const;

/** The native group name. The default theme hides it visually. */
export function SegmentedControlLabel(props: SegmentedControlLabelProps) {
  return <RadioGroupLabel {...props} />;
}
/** A track holding the choices in reading order. */
export function SegmentedControlList({ render, ref, ...props }: SegmentedControlPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.options), ref] };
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
