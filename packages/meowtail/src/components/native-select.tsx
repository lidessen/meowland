import { h, type Props, type Context } from "meowjsx";
import { type MaybeSignal } from "meowjsx/signal";

/** Native options, selection, keyboard interaction and form behavior. */
export interface NativeSelectProps extends Props {
  value?: MaybeSignal<string>;
  name?: string;
  disabled?: MaybeSignal<boolean>;
  required?: boolean;
  multiple?: boolean;
  size?: number;
  onChange?: (event: Event) => void;
  className?: Props["className"];
}

/** A native select menu, themed. */
export function NativeSelect(
  { children, ...props }: NativeSelectProps,
  context: Context<typeof NativeSelect>,
) {
  return (
    <select {...props} ref={[context.parts.root, props.ref]}>
      {children}
    </select>
  );
}
NativeSelect.meta = { name: "native-select", parts: ["root"] } as const;
