import { css, parts } from "meowcss/meowjsx";

import type { Callout } from "../../components/callout";
import { calloutOptions } from "../../components/callout.options";
import { selectorForPart } from "../selectors";
import { readingRules } from "../shared/prose.styles";
import { uiTokens } from "../tokens";

const callout = parts<typeof Callout>("callout");
const body = selectorForPart(callout.body);

export const calloutStyles = css`
  ${callout.root} {
    --callout-accent: ${uiTokens.status.info};
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    align-items: start;
    row-gap: ${uiTokens.space.group};
    column-gap: ${uiTokens.space.group};
    min-inline-size: 0;
    padding: ${uiTokens.space.section};
    border-inline-start: 3px solid var(--callout-accent);
    border-radius: ${uiTokens.radius.card};
    background: color-mix(in srgb, var(--callout-accent) 8%, ${uiTokens.surface.knockout});
    color: ${uiTokens.ink.reading};
    overflow-wrap: anywhere;

    ${calloutOptions.when({ tone: "tip" })} {
      --callout-accent: ${uiTokens.status.success};
    }
    ${calloutOptions.when({ tone: "warning" })} {
      --callout-accent: ${uiTokens.status.warning};
    }
    ${calloutOptions.when({ tone: "danger" })} {
      --callout-accent: ${uiTokens.status.danger};
    }
  }
  ${callout.root}:has(> ${callout.icon}) {
    grid-template-columns: auto minmax(0, 1fr);
  }
  ${callout.root}:has(> ${callout.icon}) > :is(${callout.title}, ${callout.body}) {
    grid-column: 2;
  }
  ${callout.icon} {
    display: inline-flex;
    align-items: center;
    min-block-size: 1lh;
    color: var(--callout-accent);
  }
  ${callout.title} {
    margin: 0;
    font-weight: ${uiTokens.type.weight.semibold};
    color: ${uiTokens.ink.primary};
  }
  ${callout.body} {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: ${uiTokens.space.prose};
  }
  ${readingRules(body, "", "")}
`;
