import { h, keyed, type Context, type Props } from "meowjsx";
import { derived, isSignal, mapSignal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { Icon } from "../icons/icon";
import { Shimmer } from "../components/shimmer";

export interface ReasoningProps extends Props {
  /** What the model is doing now, for example "Drafting the rollout policy". */
  activity: MaybeSignal<string>;
  label?: never;
  /** The summary once the work stops, for example "Thought for 12s"; the host measures it. */
  doneActivity?: MaybeSignal<string>;
  doneLabel?: never;
  /** The reasoning text the host streams in; shown as plain text, never as markup. */
  text: MaybeSignal<string>;
  active?: MaybeSignal<boolean>;
}

function splitParagraphs(value: string) {
  return value
    .split(/\n\s*\n/)
    .filter((paragraph) => paragraph.trim() !== "")
    .map((content, index) => ({ index, content }));
}

/**
 * A model's visible reasoning before it answers. While active it stays open and
 * shows the newest lines under a fading edge; when the host marks it inactive it
 * folds to one disclosure row like ChatProcess. Unrelated to the composer's
 * reasoning-effort picker (`reasoningOptions`), which chooses how much to reason.
 */
export function Reasoning(
  { activity, doneActivity, text, active = false, children, ref, ...props }: ReasoningProps,
  context: Context<typeof Reasoning>,
) {
  void children;
  const isActive = derived(() => unwrap(active));
  const icon = derived(() =>
    isActive.value ? (
      Array.from({ length: 9 }, () => <span data-reasoning-dot="true" />)
    ) : (
      <Icon name="chevron-right" />
    ),
  );
  const paragraphItems = isSignal<string>(text)
    ? mapSignal(text, splitParagraphs)
    : splitParagraphs(text);
  const paragraphs = keyed(
    paragraphItems,
    (paragraph) => paragraph.index,
    (paragraph) => <p ref={context.parts.text}>{derived(() => paragraph.value.content)}</p>,
  );
  return (
    <details
      {...props}
      open={isActive}
      data-status={derived(() => (isActive.value ? "running" : undefined))}
      aria-busy={derived(() => (isActive.value ? "true" : undefined))}
      ref={[context.parts.root, ref]}
    >
      <summary ref={context.parts.summary}>
        <span aria-hidden="true" ref={context.parts.icon}>
          {icon}
        </span>
        <span ref={context.parts.label}>
          <Shimmer
            text={derived(() =>
              isActive.value ? unwrap(activity) : (unwrap(doneActivity) ?? unwrap(activity)),
            )}
            active={isActive}
          />
        </span>
      </summary>
      <div ref={context.parts.body}>{paragraphs}</div>
    </details>
  );
}
Reasoning.meta = {
  name: "reasoning",
  parts: ["root", "summary", "icon", "label", "body", "text"],
} as const;
