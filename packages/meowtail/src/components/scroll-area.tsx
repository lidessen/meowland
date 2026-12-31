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
  createScrollAreaController,
  createScrollAreaEngine,
  type ScrollAreaAxis,
  type ScrollAreaController,
  type ScrollAreaVisibility,
} from "../internal/scroll-area";
import { attachPartAttributes } from "../internal/part-attributes";

export { createScrollAreaController };
export type { ScrollAreaAxis, ScrollAreaController, ScrollAreaVisibility };
export interface ScrollAreaProps extends Props {
  type?: ScrollAreaVisibility;
  scrollHideDelay?: number;
  stickToEnd?: boolean;
  controller?: ScrollAreaController;
  render?: (props: Props) => Child;
}
export interface ScrollAreaPartProps extends Props {
  render?: (props: Props) => Child;
}
export interface ScrollAreaScrollbarProps extends ScrollAreaPartProps {
  orientation?: "vertical" | "horizontal";
}
interface Scope {
  parts: Context<typeof ScrollArea>["parts"];
  engine: ReturnType<typeof createScrollAreaEngine>;
}
const scrollAreaContext = createContext<Scope | undefined>(undefined);
const axisContext = createContext<ScrollAreaAxis>("y");
function useScrollArea(): Scope {
  const value = useContext(scrollAreaContext);
  if (!value) throw new Error("ScrollArea parts must be rendered inside ScrollArea");
  return value;
}

/** A native scrolling viewport with optional sticky following and independently painted parts. */
export function ScrollArea(
  {
    type = "auto",
    scrollHideDelay = 600,
    stickToEnd = false,
    controller,
    render,
    children,
    ref,
    ...props
  }: ScrollAreaProps,
  context: Context<typeof ScrollArea>,
) {
  const engine = createScrollAreaEngine({ type, scrollHideDelay, stickToEnd, controller });
  context.onCleanup(engine.dispose);
  const content = (
    <scrollAreaContext.Provider value={{ parts: context.parts, engine }}>
      {children}
    </scrollAreaContext.Provider>
  );
  const bindings: Props = {
    ...props,
    ref: [composePartRef(context.parts.root), ref, engine.attachRoot],
    children: content,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
ScrollArea.meta = {
  name: "scroll-area",
  parts: ["root", "viewport", "content", "scrollbar", "thumb", "corner", "scroll-to-end"],
} as const;

export function ScrollAreaViewport({ render, children, ref, ...props }: ScrollAreaPartProps) {
  const scope = useScrollArea();
  const bindings: Props = {
    tabIndex: 0,
    ...props,
    ref: [composePartRef(scope.parts.viewport), ref, scope.engine.attachViewport],
    children,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
export function ScrollAreaContent({ render, children, ref, ...props }: ScrollAreaPartProps) {
  const scope = useScrollArea();
  const bindings: Props = {
    ...props,
    ref: [composePartRef(scope.parts.content), ref, scope.engine.attachContent],
    children,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
export function ScrollAreaScrollbar({
  orientation = "vertical",
  render,
  children,
  ref,
  ...props
}: ScrollAreaScrollbarProps) {
  const scope = useScrollArea();
  const axis = orientation === "vertical" ? "y" : "x";
  const bindings: Props = {
    ...props,
    "data-orientation": orientation,
    ref: [
      composePartRef(scope.parts.scrollbar),
      ref,
      (element: HTMLElement) => scope.engine.attachBar(axis, element),
    ],
    children: <axisContext.Provider value={axis}>{children}</axisContext.Provider>,
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
export function ScrollAreaThumb({
  render,
  children,
  ref,
  onPointerDown,
  ...props
}: ScrollAreaPartProps) {
  const scope = useScrollArea();
  const axis = useContext(axisContext);
  const bindings: Props = {
    ...props,
    ref: [
      composePartRef(scope.parts.thumb),
      ref,
      (element: HTMLElement) => scope.engine.attachThumb(axis, element),
    ],
    children,
    onPointerDown: (event: PointerEvent) => {
      if (typeof onPointerDown === "function") onPointerDown(event);
      if (!event.defaultPrevented) scope.engine.drag(axis, event);
    },
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
export function ScrollAreaCorner({ render, children, ref, ...props }: ScrollAreaPartProps) {
  const scope = useScrollArea();
  const bindings: Props = { ...props, ref: [composePartRef(scope.parts.corner), ref], children };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <div {...bindings} />;
}
export function ScrollAreaScrollToEnd({
  render,
  children,
  ref,
  onClick,
  ...props
}: ScrollAreaPartProps) {
  const scope = useScrollArea();
  const bindings: Props = {
    ...props,
    type: "button",
    ref: [composePartRef(scope.parts["scroll-to-end"]), ref],
    children,
    onClick: (event: MouseEvent) => {
      if (typeof onClick === "function") onClick(event);
      if (!event.defaultPrevented) scope.engine.scrollToEnd();
    },
  };
  attachPartAttributes(bindings);
  return render ? render(bindings) : <button {...bindings} />;
}
