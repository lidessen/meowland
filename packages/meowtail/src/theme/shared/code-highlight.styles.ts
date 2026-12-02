import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import { codeHighlightTokens } from "./code-highlight.tokens";

import type { CodeBlock } from "../../components/code-block";
const codeBlockPartRefs = parts<typeof CodeBlock>("code-block");
export const codeHighlightStyles = css`
  ${codeBlockPartRefs.root} {
    --meowtail-code-foreground: ${uiTokens.ink.primary};
    --meowtail-code-background: ${uiTokens.surface.fill};
    --meowtail-code-token-constant: ${codeHighlightTokens.constant};
    --meowtail-code-token-string: ${codeHighlightTokens.string};
    --meowtail-code-token-comment: ${codeHighlightTokens.comment};
    --meowtail-code-token-keyword: ${codeHighlightTokens.keyword};
    --meowtail-code-token-parameter: ${codeHighlightTokens.parameter};
    --meowtail-code-token-function: ${codeHighlightTokens.function};
    --meowtail-code-token-string-expression: ${codeHighlightTokens.stringExpression};
    --meowtail-code-token-punctuation: ${codeHighlightTokens.punctuation};
    --meowtail-code-token-link: ${codeHighlightTokens.link};
  }
`;
