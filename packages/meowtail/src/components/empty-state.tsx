import { h, type Props, type Context } from "meowjsx";
import { EmptyStack } from "../icons/empty-stack";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import {
  createPartScope,
  rejectUnliftedChildren,
  takeParts,
  type PartProps,
} from "../internal/part-scope";

import { emptyStateOptions } from "./empty-state.options";
export { emptyStateOptions } from "./empty-state.options";

export interface EmptyStateProps extends Props, ThemedProps<typeof emptyStateOptions> {
  title: string;
  copy?: string;
  action?: never;
  illustration?: never;
  className?: Props["className"];
}

const empty = createPartScope<Context<typeof EmptyState>["parts"]>("EmptyState");

/**
 * What a region shows while it has nothing: optional artwork, a title, a line of help and an
 * optional next step. Add an `EmptyStateIllustration` above the title and an `EmptyStateAction`
 * below the help as direct children; the state lifts them out by component identity and places
 * them around the title, so the order of the children does not matter. The state renders only those
 * parts: any other child, including a part wrapped in an element, a Fragment or a Signal, throws in
 * development instead of being dropped.
 */
export function EmptyState(
  { title, copy, className, children, ...props }: EmptyStateProps,
  context: Context<typeof EmptyState>,
) {
  const {
    parts: [illustration, action],
    rest,
  } = takeParts(children, EmptyStateIllustration, EmptyStateAction);
  rejectUnliftedChildren("EmptyState", ["EmptyStateIllustration", "EmptyStateAction"], rest);
  return (
    <div {...props} className={className} ref={[context.parts.root, props.ref]}>
      <empty.Provider value={context.parts}>
        <empty.Lift>{illustration}</empty.Lift>
        <strong ref={[context.parts.title]}>{title}</strong>
        {copy ? <span ref={[context.parts.description]}>{copy}</span> : null}
        <empty.Lift>{action}</empty.Lift>
      </empty.Provider>
    </div>
  );
}
EmptyState.meta = {
  name: "empty-state",
  parts: ["root", "illustration", "title", "description", "action"],
  style: defineStyleProps(emptyStateOptions, { defaults: { size: "default" } }),
} as const;

/** Artwork above the title. Without children it shows the default `EmptyStack`. */
export function EmptyStateIllustration({ children, ...props }: PartProps) {
  return empty.lifted("illustration", "div", {
    ...props,
    children: children === undefined ? <EmptyStack /> : children,
  });
}
/** The next step below the help text, usually a Button. */
export function EmptyStateAction(props: PartProps) {
  return empty.lifted("action", "div", props);
}
