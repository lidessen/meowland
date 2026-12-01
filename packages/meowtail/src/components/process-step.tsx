import { type Props, type Context, h } from "meowjsx";
import { createPartScope, type PartProps } from "../internal/part-scope";

export interface ProcessStepProps extends Props {
  icon?: never;
  meta?: never;
  className?: Props["className"];
}

const step = createPartScope<Context<typeof ProcessStep>["parts"]>("ProcessStep");

/**
 * One row of a ProcessGroup, composed from `ProcessStepIcon`, `ProcessStepLabel` (a single
 * truncated line) and `ProcessStepMeta` (a quiet fact at the row's end). Each part keeps its
 * column when its siblings are left out.
 */
export function ProcessStep(
  { children, className, ...props }: ProcessStepProps,
  context: Context<typeof ProcessStep>,
) {
  return (
    <div {...props} className={className} ref={[context.parts.root, props.ref]}>
      <step.Provider value={context.parts}>{children}</step.Provider>
    </div>
  );
}
ProcessStep.meta = { name: "process-step", parts: ["root", "icon", "label", "meta"] } as const;

/** A decorative mark that says what kind of step ran. */
export function ProcessStepIcon(props: PartProps) {
  return step.part("icon", "span", { "aria-hidden": "true", ...props });
}
/** What the step did, on one truncated line. */
export function ProcessStepLabel(props: PartProps) {
  return step.part("label", "span", props);
}
/** Duration, count or another quiet fact at the row's end. */
export function ProcessStepMeta(props: PartProps) {
  return step.part("meta", "span", props);
}
