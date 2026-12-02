import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Empty } from "../../components/empty";
import { emptyOptions } from "../../components/empty.options";
const emptyPartRefs = parts<typeof Empty>("empty");
export const emptyStyles = css`
  :where(${emptyPartRefs.root}) {
    box-sizing: border-box;
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.leading} ${uiTokens.type.sans};
  }
  ${emptyPartRefs.root} {
    display: grid;
    justify-items: center;
    gap: ${uiTokens.space.section};
    padding: 40px ${uiTokens.space.panel};
    text-align: center;
  }
  ${emptyPartRefs.illustration} {
    display: grid;
    justify-items: center;
    color: ${uiTokens.ink.secondary};
  }
  /* Caller artwork fills a 72px mark; the default EmptyStack keeps its own wider size. */
  ${emptyPartRefs.illustration} > svg {
    display: block;
    width: 72px;
    height: auto;
    stroke-width: 2.4;
  }
  ${emptyPartRefs.title} {
    margin: 0;
    font-family: ${uiTokens.type.display};
    font-size: ${uiTokens.type.title};
    font-weight: ${uiTokens.type.weight.display};
    letter-spacing: ${uiTokens.type.trackingTight};
  }
  ${emptyPartRefs.description} {
    max-width: 38ch;
    margin: 0;
    color: ${uiTokens.ink.secondary};
  }
  ${emptyPartRefs.root} {
    ${emptyOptions.when({ density: "compact" })} {
      gap: ${uiTokens.space.group};
      padding: ${uiTokens.space.section};
    }
  }
  ${emptyPartRefs.root}[${emptyOptions.attribute("density")}="compact"]
  ${emptyPartRefs.illustration} {
    display: none;
  }
  ${emptyPartRefs.root}[${emptyOptions.attribute("density")}="compact"]
  ${emptyPartRefs.title} {
    font-size: ${uiTokens.type.body};
  }
`;
