import { createContext, h, useContext, type Context } from "meowjsx";
import { dialogAgentOwner } from "../internal/dialog-agent";
import { HostContext, hostEdgeSignal, type HostEdge } from "../shared/host-context";
import type { MaybeSignal } from "meowjsx/signal";
import { projectDialogPart } from "../internal/dialog-preset";
import { fallbackStyle } from "../shared/layout-style";
import {
  Dialog,
  createDialogController,
  type DialogController,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
  type DialogProps,
  type DialogPartProps,
  type DialogContentProps,
} from "./dialog";

export type DrawerController = DialogController;
export function createDrawerController(): DrawerController {
  return createDialogController();
}
export interface DrawerProps extends DialogProps {
  modal?: never;
  label?: never;
  header?: never;
}
const drawerContext = createContext<Context<typeof Drawer>["parts"] | undefined>(undefined);
function useDrawer() {
  const parts = useContext(drawerContext);
  if (!parts) throw new Error("Drawer parts must be rendered inside Drawer");
  return parts;
}
/**
 * Modal navigation at the start edge, sharing Dialog's native lifecycle.
 * @keyboardFrom Dialog
 */
export function Drawer(
  { children, render, ref, ...props }: DrawerProps,
  context: Context<typeof Drawer>,
) {
  return (
    <dialogAgentOwner.Provider value={context.parts.root}>
      <Dialog
        {...props}
        modal={true}
        render={(bindings, state) => {
          const value = projectDialogPart(bindings, context.parts.root, ref);
          return render ? render(value, state) : <div {...value} />;
        }}
      >
        <drawerContext.Provider value={context.parts}>{children}</drawerContext.Provider>
      </Dialog>
    </dialogAgentOwner.Provider>
  );
}
Drawer.meta = {
  name: "drawer",
  parts: ["root", "trigger", "content", "title", "description", "close"],
  agent: ["open", "close", "setOpen"],
} as const;

export interface DrawerTriggerProps extends DialogPartProps {}
export function DrawerTrigger({ children, render, ref, ...props }: DrawerTriggerProps) {
  const parts = useDrawer();
  return (
    <DialogTrigger
      {...props}
      children={children}
      render={(bindings, state) => {
        const value = projectDialogPart(bindings, parts.trigger, ref);
        return render ? (
          render(value, state)
        ) : (
          <button type="button" {...value}>
            {children}
          </button>
        );
      }}
    />
  );
}
export interface DrawerContentProps extends DialogContentProps {
  /** Live edge contract for tables, groups and terminals in the drawer. */
  edge?: MaybeSignal<HostEdge>;
}
export function DrawerContent({
  children,
  edge = "contained",
  render,
  ref,
  ...props
}: DrawerContentProps) {
  const parts = useDrawer();
  // The start-edge sheet keeps its position even when no stylesheet is loaded.
  const placement: Record<string, string | number> = {
    position: "fixed",
    inset: "0 auto 0 0",
    boxSizing: "border-box",
    width: "min(300px, 86vw)",
    maxWidth: "none",
    height: "100dvh",
    maxHeight: "none",
    margin: 0,
    overflow: "hidden",
  };
  return (
    <DialogContent
      {...props}
      children={
        <HostContext.Provider value={hostEdgeSignal(edge)}>{children}</HostContext.Provider>
      }
      render={(bindings, state) => {
        const projected = projectDialogPart(bindings, parts.content, ref);
        const value = { ...projected, style: fallbackStyle(projected.style, placement) };
        return render ? render(value, state) : <dialog {...value} />;
      }}
    />
  );
}
export interface DrawerTitleProps extends DialogPartProps {}
export function DrawerTitle({ children, render, ref, ...props }: DrawerTitleProps) {
  const parts = useDrawer();
  return (
    <DialogTitle
      {...props}
      children={children}
      render={(bindings, state) => {
        const value = projectDialogPart(bindings, parts.title, ref);
        return render ? render(value, state) : <h2 {...value}>{children}</h2>;
      }}
    />
  );
}
export interface DrawerDescriptionProps extends DialogPartProps {}
export function DrawerDescription({ children, render, ref, ...props }: DrawerDescriptionProps) {
  const parts = useDrawer();
  return (
    <DialogDescription
      {...props}
      children={children}
      render={(bindings, state) => {
        const value = projectDialogPart(bindings, parts.description, ref);
        return render ? render(value, state) : <p {...value}>{children}</p>;
      }}
    />
  );
}
export interface DrawerCloseProps extends DialogPartProps {}
export function DrawerClose({ children, render, ref, ...props }: DrawerCloseProps) {
  const parts = useDrawer();
  return (
    <DialogClose
      {...props}
      children={children}
      render={(bindings, state) => {
        const value = projectDialogPart(bindings, parts.close, ref);
        return render ? render(value, state) : <button {...value} />;
      }}
    />
  );
}
