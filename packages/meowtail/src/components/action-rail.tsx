import { h, type Props, type Context } from "meowjsx";
import {
  createPartScope,
  rejectUnliftedChildren,
  takeParts,
  type PartProps,
} from "../internal/part-scope";

export interface ActionRailProps extends Props {
  leading?: never;
  trailing?: never;
  submit?: never;
  className?: Props["className"];
}

const rail = createPartScope<Context<typeof ActionRail>["parts"]>("ActionRail");

/**
 * An action row with wrapping groups. Compose it from `ActionRailLeading`, `ActionRailTrailing`
 * and `ActionRailSubmit` as direct children, in any order: the rail lifts them out by component
 * identity, keeps each group in its own column (an omitted one stays an empty column) and owns
 * order, start/end anchoring, the gap between groups and the rule that the submit action stays
 * visible. The rail renders only those parts: any other child, including a part wrapped in an
 * element, a Fragment or a Signal, throws in development instead of being dropped.
 */
export function ActionRail(
  { children, className, ref, ...props }: ActionRailProps,
  context: Context<typeof ActionRail>,
) {
  const {
    parts: [leading, trailing, submit],
    rest,
  } = takeParts(children, ActionRailLeading, ActionRailTrailing, ActionRailSubmit);
  rejectUnliftedChildren(
    "ActionRail",
    ["ActionRailLeading", "ActionRailTrailing", "ActionRailSubmit"],
    rest,
  );
  return (
    <div {...props} className={className} ref={[context.parts.root, ref]}>
      <rail.Provider value={context.parts}>
        {leading.length ? <rail.Lift>{leading}</rail.Lift> : <div ref={context.parts.leading} />}
        {trailing.length ? <rail.Lift>{trailing}</rail.Lift> : <div ref={context.parts.trailing} />}
        {submit.length ? <rail.Lift>{submit}</rail.Lift> : <div ref={context.parts.submit} />}
      </rail.Provider>
    </div>
  );
}
ActionRail.meta = {
  name: "action-rail",
  parts: ["root", "leading", "trailing", "submit"],
} as const;

/** Actions anchored to the start of the row. */
export function ActionRailLeading(props: PartProps) {
  return rail.lifted("leading", "div", props);
}
/** Selection or secondary actions that stay together before the submit action. */
export function ActionRailTrailing(props: PartProps) {
  return rail.lifted("trailing", "div", props);
}
/** The final action; flexible leading and trailing actions wrap to keep it visible. */
export function ActionRailSubmit(props: PartProps) {
  return rail.lifted("submit", "div", props);
}
