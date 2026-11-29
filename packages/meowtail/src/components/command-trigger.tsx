import { h, type Context, type Props } from "meowjsx";
import type { MaybeSignal } from "meowjsx/signal";
import { Icon } from "../icons/icon";
import { ShortcutKeys } from "./shortcut-keys";

export interface CommandTriggerProps extends Props {
  /** The visible prompt, such as "Search or run a command". It is also the accessible name. */
  label: string;
  /**
   * The shortcut as the reader should see it, such as `["⌘", "K"]` on Apple platforms and
   * `["Ctrl", "K"]` elsewhere. The command owner chooses the labels, as for ShortcutKeys.
   */
  shortcut?: readonly string[];
  /** Opens the host's command surface, usually a CommandPalette. */
  onClick?: (event: MouseEvent) => void;
  disabled?: MaybeSignal<boolean>;
  className?: Props["className"];
}

/**
 * A field-shaped button that opens a command or search surface and shows its shortcut. It does
 * not filter by itself: typing happens in the surface it opens.
 */
export function CommandTrigger(
  { label, shortcut, onClick, disabled, className, ref, ...props }: CommandTriggerProps,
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
      ref={[context.parts.root, ref]}
    >
      <span ref={[context.parts.icon]}>
        <Icon name="search" size={14} />
      </span>
      <span ref={[context.parts.label]}>{label}</span>
      {shortcut?.length ? (
        <span ref={[context.parts.shortcut]} aria-hidden="true">
          <ShortcutKeys keys={shortcut} />
        </span>
      ) : null}
    </button>
  );
}
CommandTrigger.meta = {
  name: "command-trigger",
  parts: ["root", "icon", "label", "shortcut"],
} as const;
