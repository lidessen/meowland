import { composePartRef, h, type Child, type Context, type Props } from "meowjsx";
import { createPartScope } from "../internal/part-scope";
import { attachPartAttributes } from "../internal/part-attributes";

export interface DialogHeaderPartProps extends Props {
  render?: (bindings: Props) => Child;
}

export interface DialogHeaderProps extends DialogHeaderPartProps {
  title?: never;
  eyebrow?: never;
  description?: never;
  actions?: never;
  titleId?: never;
  descriptionId?: never;
}

const headerScope = createPartScope<Context<typeof DialogHeader>["parts"]>("DialogHeader");

/** Arrange a dialog's identity and header actions in a shared title block. */
export function DialogHeader(
  { children, render, ref, ...props }: DialogHeaderProps,
  context: Context<typeof DialogHeader>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: <headerScope.Provider value={context.parts}>{children}</headerScope.Provider>,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <header {...bindings} />;
}
DialogHeader.meta = {
  name: "dialog-header",
  parts: ["root", "identity", "eyebrow", "title", "description", "actions"],
} as const;

export function DialogHeaderIdentity(props: DialogHeaderPartProps) {
  return headerScope.part("identity", "div", props);
}
export function DialogHeaderEyebrow(props: DialogHeaderPartProps) {
  return headerScope.part("eyebrow", "span", props);
}
export function DialogHeaderTitle(props: DialogHeaderPartProps) {
  return headerScope.part("title", "h2", props);
}
export function DialogHeaderDescription(props: DialogHeaderPartProps) {
  return headerScope.part("description", "p", props);
}
export function DialogHeaderActions(props: DialogHeaderPartProps) {
  return headerScope.part("actions", "div", props);
}
