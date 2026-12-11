import { css, parts } from "meowcss/meowjsx";
import type { TableOfContents } from "../../components/table-of-contents";
import { uiTokens } from "../tokens";
import { ui } from "../utilities";

const toc = parts<typeof TableOfContents>("table-of-contents");

export const tableOfContentsStyles = css`
  ${toc.root} {
    min-width: 0;
    font: ${uiTokens.type.body} / ${uiTokens.type.line.body} ${uiTokens.type.sans};
  }

  ${toc.list} {
    margin: 0;
    padding: 0;
    list-style: none;
  }

  ${toc.item} > ${toc.list} {
    margin-inline-start: min(${uiTokens.space.section}, 6%);
    padding-inline-start: ${uiTokens.space.group};
    border-inline-start: ${uiTokens.line.width} solid ${uiTokens.line.divider};
  }

  ${toc.link} {
    display: block;
    padding: ${uiTokens.space.group};
    border-radius: ${uiTokens.radius.row};
    color: ${uiTokens.ink.secondary};
    overflow-wrap: anywhere;
    text-decoration: none;
  }

  ${toc.link}:hover {
    color: ${uiTokens.ink.primary};
    text-decoration: underline;
  }

  ${toc.link}[aria-current="location"] {
    color: ${uiTokens.accent.ink};
    background: ${uiTokens.accent.selected};
    font-weight: ${uiTokens.type.weight.medium};
  }

  ${toc.link}:focus-visible {
    ${ui.focus.ring}
  }
`;
