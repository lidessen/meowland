import { h, type Props, type Context } from "meowjsx";
import { sectionLevelContext } from "../components/heading-level";

export interface LegacyDialogProps extends Props {
  labelledBy?: string;
  describedBy?: string;
  className?: Props["className"];
}

/**
 * The native dialog element, themed; Modal builds a complete dialog on top of it. Its title is
 * an h2 (`DialogHeader`), so sections and card titles inside it start at h3.
 */
export function LegacyDialog(
  { labelledBy, describedBy, className, children, ref, ...props }: LegacyDialogProps,
  context: Context<typeof LegacyDialog>,
) {
  return (
    <dialog
      {...props}
      className={className}
      aria-labelledby={labelledBy}
      aria-describedby={describedBy}
      ref={[context.parts.root, ref]}
    >
      <sectionLevelContext.Provider value={2}>{children}</sectionLevelContext.Provider>
    </dialog>
  );
}
LegacyDialog.meta = { name: "legacy-dialog", parts: ["root"] } as const;
