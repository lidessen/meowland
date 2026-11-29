import { h, type Child, type Context, type Props } from "meowjsx";

export interface StatGroupProps extends Props {
  /** The group's accessible name, such as "Run summary". */
  label: string;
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
 * agent and steps. Pass `Stat` children, usually at `size="compact"`; the strip wraps to more rows
 * when it runs out of width.
 */
export function StatGroup(
  { label, className, children, ref, ...props }: StatGroupProps,
  context: Context<typeof StatGroup>,
) {
  return (
    <div
      {...props}
      role="group"
      aria-label={label}
      className={className}
      ref={[context.parts.root, ref]}
    >
      {items(children).map((child) => (
        <div ref={[context.parts.item]}>{child}</div>
      ))}
    </div>
  );
}
StatGroup.meta = { name: "stat-group", parts: ["root", "item"] } as const;
