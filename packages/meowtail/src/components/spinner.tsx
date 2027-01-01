import { h, type Props, type Context } from "meowjsx";
import { derived, isSignal, unwrap } from "meowjsx/signal";
import { LoaderCircleIcon } from "../internal/chrome-icons";

export interface SpinnerProps extends Props {
  label?: never;
  className?: Props["className"];
}

function hasLabelSource(value: unknown): boolean {
  if (isSignal(value)) return true;
  if (value === undefined || value === null || value === false || value === true) return false;
  if (typeof value === "string") return value.trim().length > 0;
  if (Array.isArray(value)) return value.some(hasLabelSource);
  return true;
}

/** An indeterminate loading indicator whose children say what is loading. */
export function Spinner(
  { children, className, role, ...props }: SpinnerProps,
  context: Context<typeof Spinner>,
) {
  const hasLabel = hasLabelSource(props["aria-label"]) || hasLabelSource(props["aria-labelledby"]);
  const hasChildren = hasLabelSource(children);
  const resolvedRole = derived(() => {
    if (role !== undefined) return unwrap(role);
    const hidden = unwrap(props["aria-hidden"]);
    if (hidden === true || hidden === "true") return undefined;
    return hasLabel || hasChildren ? "status" : undefined;
  });
  return (
    <span
      {...props}
      className={className}
      role={resolvedRole}
      ref={[context.parts.root, props.ref]}
    >
      <span aria-hidden={"true"} ref={[context.parts.icon]}>
        <LoaderCircleIcon />
      </span>
      <span ref={[context.parts.label]}>{children}</span>
    </span>
  );
}
Spinner.meta = { name: "spinner", parts: ["root", "icon", "label"] } as const;
