import {
  composePartRef,
  createContext,
  h,
  useContext,
  type Child,
  type Context,
  type Props,
} from "meowjsx";
export interface PageHeaderProps extends Props {
  title?: never;
  description?: never;
  titleId?: never;
  leading?: never;
  actions?: never;
  render?: (props: Props) => Child;
}
export interface PageHeaderPartProps extends Props {
  render?: (props: Props) => Child;
}
const headerContext = createContext<Context<typeof PageHeader>["parts"] | null>(null);
function useParts() {
  const parts = useContext(headerContext);
  if (!parts) throw new Error("PageHeader parts require a PageHeader");
  return parts;
}
/** A page-level title block; heading depth stays owned by the surrounding Page and Section. */
export function PageHeader(
  { children, render, ref, ...props }: PageHeaderProps,
  context: Context<typeof PageHeader>,
) {
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref],
    children: <headerContext.Provider value={context.parts}>{children}</headerContext.Provider>,
  };
  return render ? render(bindings) : <header {...bindings} />;
}
PageHeader.meta = {
  name: "page-header",
  parts: ["root", "copy", "heading", "leading", "title", "description", "actions"],
} as const;
export function PageHeaderCopy({ render, ref, ...props }: PageHeaderPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.copy), ref] };
  return render ? render(bindings) : <div {...bindings} />;
}
export function PageHeaderHeading({ render, ref, ...props }: PageHeaderPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.heading), ref] };
  return render ? render(bindings) : <div {...bindings} />;
}
export function PageHeaderLeading({ render, ref, ...props }: PageHeaderPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.leading), ref] };
  return render ? render(bindings) : <div {...bindings} />;
}
export function PageHeaderTitle({ render, ref, ...props }: PageHeaderPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.title), ref] };
  return render ? render(bindings) : <h1 {...bindings} />;
}
export function PageHeaderDescription({ render, ref, ...props }: PageHeaderPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.description), ref] };
  return render ? render(bindings) : <p {...bindings} />;
}
export function PageHeaderActions({ render, ref, ...props }: PageHeaderPartProps) {
  const parts = useParts();
  const bindings: Props = { ...props, ref: [composePartRef(parts.actions), ref] };
  return render ? render(bindings) : <div {...bindings} />;
}
