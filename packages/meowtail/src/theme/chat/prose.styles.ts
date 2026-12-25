import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { headingSpaceAfter, headingSpaceBefore, readingRules } from "../shared/prose.styles";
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
  /* Chat bubbles use margins instead of grid gap, so headings own the full vertical rhythm. */
  ${chatBubblePartRefs.root} > :where(h1, h2, h3, h4, h5, h6) {
    margin-top: ${headingSpaceBefore};
    margin-bottom: 0;
  }
  ${chatBubblePartRefs.root} > :where(h1, h2, h3, h4, h5, h6) + :where(*) {
    margin-top: ${headingSpaceAfter};
  }
  ${chatBubblePartRefs.root} > :where(:is(h1, h2, h3, h4, h5, h6):first-child) {
    margin-top: 0;
  }
`;
