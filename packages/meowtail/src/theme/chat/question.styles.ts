import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { chatTokens } from "./tokens";

import type { Question } from "../../chat/question";
const questionPartRefs = parts<typeof Question>("question");
export const questionStyles = css`
  ${questionPartRefs.root} {
    box-sizing: border-box;
    width: 100%;
    max-width: 38rem;
    padding: 16px 20px;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    box-shadow: ${uiTokens.shadow.raised};
    border-radius: ${uiTokens.radius.card};
    background: ${uiTokens.surface.raised};
    color: ${uiTokens.ink.primary};
    font: ${chatTokens.fontBody} / ${chatTokens.leading} ${uiTokens.type.sans};
  }
  ${questionPartRefs.root}[hidden] {
    display: none;
  }
  ${questionPartRefs.eyebrow} {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
    font-weight: ${uiTokens.type.weight.medium};
    margin-bottom: ${uiTokens.space.group};
  }
  ${questionPartRefs.title} {
    margin: 0;
    font-size: ${uiTokens.type.body};
    font-weight: ${uiTokens.type.weight.medium};
    line-height: ${uiTokens.type.line.reading};
    overflow-wrap: anywhere;
  }
  ${questionPartRefs.description} {
    margin: ${uiTokens.space.group} 0 0;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.body};
    line-height: ${uiTokens.type.leading};
  }
  ${questionPartRefs.content} {
    margin-top: 16px;
    min-width: 0;
  }
  ${questionPartRefs.feedback} {
    margin-top: ${uiTokens.space.section};
    font-size: ${uiTokens.type.body};
    line-height: ${uiTokens.type.leading};
  }
  ${questionPartRefs.feedback}:has(> [hidden]:only-child) {
    display: none;
  }
  ${questionPartRefs.actions} {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: ${uiTokens.space.group};
    margin-top: ${uiTokens.space.section};
  }
`;
