import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Container } from "../../components/container";
import type { Page } from "../../components/page";
import { pageOptions } from "../../components/page.options";
const pagePartRefs = parts<typeof Page>("page");
const containerPartRefs = parts<typeof Container>("container");
const page = (part: keyof typeof pagePartRefs) => pagePartRefs[part];

export const pageStyles = css`
  ${page("root")} {
    box-sizing: border-box;
    min-width: 0;
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.leading} ${uiTokens.type.sans};
  }

  /* A focused page fills the block size it is given and centers its column in it. Auto margins
     center a column that fits and leave one that does not at the start edge, so a tall card is
     never clipped above the scroll origin. */
  ${page("root")} {
    ${pageOptions.when({ align: "center" })} {
      display: flex;
      flex-direction: column;
      min-height: 100%;
    }
  }
  ${page("root")}[${pageOptions.attribute("align")}="center"] > ${containerPartRefs.root} {
    margin-block: auto;
  }

  /* The identity block: an optional eyebrow sits above PageHeader's h1. */
  ${page("heading")} {
    display: grid;
    gap: ${uiTokens.space.group};
    min-width: 0;
  }
  ${page("eyebrow")} {
    margin: 0;
    min-width: 0;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
    font-weight: ${uiTokens.type.weight.medium};
    letter-spacing: ${uiTokens.type.trackingCaps};
    line-height: ${uiTokens.type.line.caption};
    overflow-wrap: anywhere;
  }

  /* A toolbar is a control row, not another reading column. */
  ${page("toolbar")} {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: ${uiTokens.space.group};
    min-width: 0;
  }
  ${page("notice")} {
    min-width: 0;
  }

  /* The page owns the vertical rhythm: one section step between its regions and
     between the sections in the content. */
  ${page("content")} {
    display: grid;
    gap: ${uiTokens.space.section};
    min-width: 0;
  }
  ${page("content")} > * {
    min-width: 0;
  }
`;
