import type { CSSFragment, ScopedTokens } from "meowcss/meowjsx";
import type { TokenSet } from "meowcss";

/** The families a theme can add to the core, by name. */
export type ThemeFamilyName = "chat";

/**
 * A set of component styles a theme adds to the always-present core. Families are built inside
 * Meowtail; `defineMeowtailTheme` places each group where the cascade needs it.
 */
export interface ThemeFamily {
  readonly name: ThemeFamilyName;
  /** Optional token sets required by the family's rules. */
  readonly tokens?: readonly (TokenSet | ScopedTokens)[];
  /** Component rules, after every core component rule. */
  readonly components: readonly CSSFragment[];
  /** Rules shared with core families, after the core's shared rules. */
  readonly shared: readonly CSSFragment[];
  /** Composites that restyle the family's own parts, after everything above. */
  readonly composites: readonly CSSFragment[];
}

/** The components the chat family paints; a theme plugin warns when one renders without it. */
export const chatFamilyComponents: ReadonlySet<string> = /* @__PURE__ */ new Set([
  "assistant-composer",
  "assistant-markdown",
  "assistant-message",
  "assistant-part",
  "assistant-question",
  "assistant-steps",
  "assistant-view",
  "assistant-work-detail",
  "assistant-work-row",
  "attachments",
  "chat-bubble",
  "chat-frame",
  "chat-header",
  "chat-process",
  "chat-status",
  "composer-panel",
  "conversation",
  "conversation-latest",
  "message",
  "message-actions",
  "message-list",
  "message-list-content",
  "message-list-date",
  "message-list-item",
  "prompt-input",
  "question",
  "reasoning",
  "task",
  "tool",
]);
