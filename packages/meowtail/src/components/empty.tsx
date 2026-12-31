import { h, type Props, type Context } from "meowjsx";
import { EmptyStack } from "../icons/empty-stack";
import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import {
  createPartScope,
  rejectUnliftedChildren,
  takeParts,
  type PartProps,
} from "../internal/part-scope";

import { partAttributes } from "../internal/part-attributes";
import { emptyOptions } from "./empty.options";
export { emptyOptions } from "./empty.options";

export interface EmptyProps extends Props, ThemedProps<typeof emptyOptions> {
  title: string;
  copy?: string;
  action?: never;
  illustration?: never;
  className?: Props["className"];
}

const empty = createPartScope<Context<typeof Empty>["parts"]>("Empty");

/**
 * What a region shows while it has nothing: optional artwork, a title, a line of help and an
 * optional next step. Add an `EmptyIllustration` above the title and an `EmptyAction`
 * below the help as direct children; the state lifts them out by component identity and places
 * them around the title, so the order of the children does not matter. The state renders only those
 * parts: any other child, including a part wrapped in an element, a Fragment or a Signal, throws in
 * development instead of being dropped.
 */
export function Empty(
  { title, copy, className, children, density: _density, ...props }: EmptyProps,
  context: Context<typeof Empty>,
) {
  const attributes = partAttributes([context.parts.root, props.ref], props);
  const {
    parts: [illustration, action],
    rest,
  } = takeParts(children, EmptyIllustration, EmptyAction);
  rejectUnliftedChildren("Empty", ["EmptyIllustration", "EmptyAction"], rest);
  return (
    <div {...props} {...attributes} className={className} ref={[context.parts.root, props.ref]}>
      <empty.Provider value={context.parts}>
        <empty.Lift>{illustration}</empty.Lift>
        <strong ref={[context.parts.title]}>{title}</strong>
        {copy ? <span ref={[context.parts.description]}>{copy}</span> : null}
        <empty.Lift>{action}</empty.Lift>
      </empty.Provider>
    </div>
  );
}
Empty.meta = {
  name: "empty",
  parts: ["root", "illustration", "title", "description", "action"],
  style: defineStyleProps(emptyOptions, { defaults: { density: "default" } }),
} as const;

/** Artwork above the title. Without children it shows the default `EmptyStack`. */
export function EmptyIllustration({ children, ...props }: PartProps) {
  return empty.lifted("illustration", "div", {
    ...props,
    children: children === undefined ? <EmptyStack /> : children,
  });
}
/** The next step below the help text, usually a Button. */
export function EmptyAction(props: PartProps) {
  return empty.lifted("action", "div", props);
}
