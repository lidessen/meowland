import { h, type Context, type Props } from "meowjsx";
import type { MaybeSignal } from "meowjsx/signal";
import { SearchIcon } from "../internal/chrome-icons";
import { shortcutLayerPriority } from "../internal/popup";
import { registerElementShortcut } from "../internal/shortcuts";
import { Kbd } from "./kbd";

export interface CommandTriggerProps extends Props {
  /** The visible prompt is supplied as children, or use aria-label / aria-labelledby. */
  label?: never;
  /** A chord such as mod+k; fixed for the mount. */
  shortcut?: string;
  /** Opens the host's command surface, usually a Command. */
  onClick?: (event: MouseEvent) => void;
  disabled?: MaybeSignal<boolean>;
  className?: Props["className"];
}

/**
 * A field-shaped button that opens a command or search surface and shows its shortcut. It does
 * not filter by itself: typing happens in the surface it opens.
 * @keyboard Enter, Space | Activate the focused command trigger.
 * @keyboard Configured shortcut | Activate the available trigger with its `shortcut` chord.
 */
export function CommandTrigger(
  { children, shortcut, onClick, disabled, className, ref, ...props }: CommandTriggerProps,
  context: Context<typeof CommandTrigger>,
) {
  return (
    <button
      {...props}
      type="button"
      aria-haspopup="dialog"
      disabled={disabled}
      onClick={onClick}
      className={className}
      ref={[
        context.parts.root,
        ref,
        (element: HTMLElement) =>
          registerElementShortcut(element, shortcut, () => shortcutLayerPriority(element)),
      ]}
    >
      <span ref={[context.parts.icon]}>
        <SearchIcon size={14} />
      </span>
      <span ref={[context.parts.label]}>{children}</span>
      {shortcut?.length ? (
        <span ref={[context.parts.shortcut]} aria-hidden="true">
          <Kbd keys={shortcut.split("+")} />
        </span>
      ) : null}
    </button>
  );
}
CommandTrigger.meta = {
  name: "command-trigger",
  parts: ["root", "icon", "label", "shortcut"],
} as const;
