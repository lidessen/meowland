import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";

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

type Parts = Context<typeof DialogHeader>["parts"];
const headerContext = createContext<Parts | null>(null);

/** Arrange a dialog's identity and header actions in a shared title block. */
export function DialogHeader(
  {
    title: _title,
    eyebrow: _eyebrow,
    description: _description,
    actions: _actions,
    titleId: _titleId,
    descriptionId: _descriptionId,
    children,
    render,
    ref,
    ...props
  }: DialogHeaderProps,
  context: Context<typeof DialogHeader>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: <headerContext.Provider value={context.parts}>{children}</headerContext.Provider>,
  };
  return render ? render(bindings) : <header {...bindings} />;
}
DialogHeader.meta = {
  name: "dialog-header",
  parts: ["root", "identity", "eyebrow", "title", "description", "actions"],
} as const;

function headerPart(
  key: keyof Parts,
  tag: string,
  { render, ref, ...props }: DialogHeaderPartProps,
) {
  const parts = useContext(headerContext);
  if (!parts) throw new Error("DialogHeader parts must be rendered inside DialogHeader");
  const bindings: Props = { ...props, ref: [composePartRef(parts[key]), ref] };
  return render ? render(bindings) : h(tag, bindings);
}

export function DialogHeaderIdentity(props: DialogHeaderPartProps) {
  return headerPart("identity", "div", props);
}

export function DialogHeaderEyebrow(props: DialogHeaderPartProps) {
  return headerPart("eyebrow", "span", props);
}

export function DialogHeaderTitle(props: DialogHeaderPartProps) {
  return headerPart("title", "h2", props);
}

export function DialogHeaderDescription(props: DialogHeaderPartProps) {
  return headerPart("description", "p", props);
}

export function DialogHeaderActions(props: DialogHeaderPartProps) {
  return headerPart("actions", "div", props);
}
