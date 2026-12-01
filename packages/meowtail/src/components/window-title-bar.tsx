import { h, type Context, type Props } from "meowjsx";
import { createPartScope, type PartProps } from "../internal/part-scope";

export interface WindowTitleBarProps extends Props {
  title?: never;
  leading?: never;
  trailing?: never;
  className?: Props["className"];
}

const bar = createPartScope<Context<typeof WindowTitleBar>["parts"]>("WindowTitleBar");

/**
 * The title bar of a window whose native title bar is hidden but whose window controls remain
 * (a desktop shell). Compose it from `WindowTitleBarLeading`, `WindowTitleBarTitle` and
 * `WindowTitleBarTrailing`; each keeps its own column, so the title stays centred when a side is
 * left out. The shell reports the room it needs as `--mygo-titlebar-height`,
 * `--mygo-titlebar-inset-left` (traffic lights) and `--mygo-titlebar-inset-right`; the bar keeps
 * clear of that room and marks itself as the window's drag area with `--app-region: drag`, while
 * buttons, links and fields inside it opt out. Double-click zooming is the shell's job.
 *
 * The component does not detect the platform: the host renders it only where the shell exists,
 * and in a browser tab the variables fall back to a plain bar.
 */
export function WindowTitleBar(
  { className, children, ref, ...props }: WindowTitleBarProps,
  context: Context<typeof WindowTitleBar>,
) {
  return (
    <header {...props} className={className} ref={[context.parts.root, ref]}>
      <bar.Provider value={context.parts}>{children}</bar.Provider>
    </header>
  );
}
WindowTitleBar.meta = {
  name: "window-title-bar",
  parts: ["root", "leading", "title", "trailing"],
} as const;

/** After the native window controls, for example navigation. Interactive children stay clickable. */
export function WindowTitleBarLeading(props: PartProps) {
  return bar.part("leading", "div", props);
}
/** Window or page name, centred between the sides. Part of the drag area. */
export function WindowTitleBarTitle(props: PartProps) {
  return bar.part("title", "div", props);
}
/** Window-level actions at the far edge. Interactive children stay clickable. */
export function WindowTitleBarTrailing(props: PartProps) {
  return bar.part("trailing", "div", props);
}
