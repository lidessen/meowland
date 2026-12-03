import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { readingRules } from "../shared/prose.styles";
import { selectorForPart } from "../selectors";
import type { AssistantMarkdown } from "../../chat/assistant-markdown";
import type { ChatBubble } from "../../chat/bubble";
import type { Message } from "../../chat/message";
const assistantMarkdownPartRefs = parts<typeof AssistantMarkdown>("assistant-markdown");
const chatBubblePartRefs = parts<typeof ChatBubble>("chat-bubble");
const messagePartRefs = parts<typeof Message>("message");
const markdown = selectorForPart(assistantMarkdownPartRefs.root);
const chatScope = `:where(${selectorForPart(messagePartRefs.content)}, ${selectorForPart(chatBubblePartRefs.root)}, ${markdown})`;

/** The same rhythm for chat message content, chat bubbles and rendered assistant markdown. */
export const chatProseStyles = css`
  ${markdown} {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: ${uiTokens.space.prose};
  }
  ${readingRules(
    chatScope,
    css`
      /* Chat bubbles are not grids, so their blocks space by margin. */
      ${chatBubblePartRefs.root} > * + * {
        margin-top: ${uiTokens.space.prose};
      }
    `,
    "",
  )}
`;
