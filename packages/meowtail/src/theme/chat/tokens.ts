import { defineTokens } from "meowcss";

/** Chat-only measures; colors and surfaces come from uiTokens. */
export const chatTokens = defineTokens("chat", {
  /* Deliberately chat-local so enlarging the conversation does not resize other reading surfaces. */
  fontBody: "14px",
  leading: "1.7142857143",
  listGap: "24px",
  listMaxWidth: "720px",
  readingInset: "24px",
  /** Between a row's leading glyph and its label; expanded bodies indent by the same pair. */
  leadingGap: "6px",
  /** The line box of a process row; the list measures its own rows by it. */
  rowLine: "24px",
  userMaxWidth: "70.2%",
  bubbleRadius: "18px",
  /** The composer bar's rounded ends. */
  composerRadius: "24px",
});
