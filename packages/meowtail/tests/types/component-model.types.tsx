/**
 * Typechecked copy of the canonical examples in packages/meowtail/AGENTS.md
 * (Component model, Styling). The component and style bodies match those examples.
 * This module merges them so one typecheck covers both, and it imports uiTokens from
 * this file's location. Teaching fixtures only: not registered, not exported from the package.
 */
import { h, type Child, type Context, type Props } from "meowjsx";
import { isSignal, mapSignal, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { defineOptions } from "meowcss";
import { css, defineStyleProps, parts, type ThemedProps } from "meowcss/meowjsx";
import { createChangeDetails, type ChangeDetails } from "../../src/shared/change-details";
import { uiTokens } from "../../src/theme/tokens";
import { ui } from "../../src/theme/utilities";

export interface ToggleProps extends Props {
  /** Controlled when provided. A Signal keeps it live. */
  pressed?: MaybeSignal<boolean>;
  defaultPressed?: boolean;
  disabled?: MaybeSignal<boolean>;
  /** Proposes a change before it applies. Calling `details.cancel()` rejects it. */
  onPressedChange?: (pressed: boolean, details: ChangeDetails<"action-press">) => void;
}

/** Setup runs once. Only the bound Signals below change after mount. */
export function Toggle(
  {
    pressed,
    defaultPressed = false,
    disabled = false,
    onPressedChange,
    children,
    ref,
    ...props
  }: ToggleProps,
  context: Context<typeof Toggle>,
) {
  const local = signal(defaultPressed);
  // Presence decides the owner. false is a controlled value.
  const current = pressed !== undefined ? pressed : local;
  const ariaPressed = isSignal<boolean>(current) ? mapSignal(current, String) : String(current);
  return (
    <button
      {...props}
      ref={[context.parts.root, ref]}
      type="button"
      aria-pressed={ariaPressed}
      data-pressed={current}
      disabled={disabled}
      onClick={(event: MouseEvent) => {
        // A controlled Toggle with no handler cannot change.
        if (pressed !== undefined && !onPressedChange) return;
        const next = !unwrap(current);
        const details = createChangeDetails("action-press", event);
        onPressedChange?.(next, details);
        if (details.canceled) return;
        if (pressed === undefined) local.value = next;
      }}
    >
      {children}
    </button>
  );
}
Toggle.meta = { name: "toggle", parts: ["root"] } as const;

export const calloutOptions = defineOptions("callout", {
  tone: ["neutral", "accent"],
});

export interface CalloutProps extends Props, ThemedProps<typeof calloutOptions> {
  /** Plain text data. A region that takes markup is a part, not a prop. */
  title: string;
}

/** Parts and options only. The look lives in calloutStyles. */
export function Callout(
  { title, children, ref, ...props }: CalloutProps,
  context: Context<typeof Callout>,
) {
  return (
    <aside {...props} ref={[context.parts.root, ref]}>
      <strong ref={context.parts.title}>{title}</strong>
      {children}
    </aside>
  );
}
Callout.meta = {
  name: "callout",
  parts: ["root", "title"],
  style: defineStyleProps(calloutOptions, { defaults: { tone: "neutral" } }),
} as const;

const calloutPartRefs = parts<typeof Callout>("callout");
export const calloutStyles = css`
  ${calloutPartRefs.root} {
    display: grid;
    gap: ${uiTokens.space.group};
    padding: ${uiTokens.space.group};
    ${ui.text.body}
    background: ${uiTokens.surface.fill};
    border-radius: ${uiTokens.radius.lg};
  }
  ${calloutPartRefs.title} {
    font-weight: ${uiTokens.type.weight.medium};
  }
  ${calloutPartRefs.root} {
    ${calloutOptions.when({ tone: "accent" })} {
      color: ${uiTokens.action.primary};
      background: ${uiTokens.action.soft};
    }
  }
`;

const pressed = signal(false);
const sample: Child = h(
  Toggle,
  {
    pressed,
    disabled: signal(true),
    onPressedChange: (next: boolean, details: ChangeDetails<"action-press">) => {
      if (!next) details.cancel();
    },
  },
  "Bold",
);
const accent: JSX.Element = (
  <Callout title="Note" tone="accent">
    Body
  </Callout>
);
// @ts-expect-error tone is the callout option axis, not a free string.
const invalidTone: JSX.Element = <Callout title="Note" tone="loud" />;
void sample;
void accent;
void invalidTone;
void calloutStyles;
