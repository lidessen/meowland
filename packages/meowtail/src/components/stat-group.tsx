import { warnWithoutName } from "../internal/accessible-name";
import { h, type Child, type Context, type Props } from "meowjsx";

export interface StatGroupProps extends Props {
  /** The group's accessible name, such as "Run summary". */
  "aria-label": string;
  label?: never;
  className?: Props["className"];
}

function items(children: Child | undefined): Child[] {
  const list = Array.isArray(children) ? (children as unknown[]).flat(Infinity) : [children];
  return list.filter(
    (child) => child !== undefined && child !== null && child !== false,
  ) as Child[];
}

/**
 * Related figures in one outlined strip, divided by hairlines, such as a run's status, duration,
 * agent and steps. Pass `Stat` children, usually at `density="compact"`; the strip wraps to more rows
 * when it runs out of width.
 */
export function StatGroup(
  { className, children, ref, ...props }: StatGroupProps,
  context: Context<typeof StatGroup>,
) {
  warnWithoutName("StatGroup", props);
  return (
    <div {...props} role="group" className={className} ref={[context.parts.root, ref]}>
      {items(children).map((child) => (
        <div ref={[context.parts.item]}>{child}</div>
      ))}
    </div>
  );
}
StatGroup.meta = { name: "stat-group", parts: ["root", "item"] } as const;
