import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Fieldset } from "../../components/fieldset";
const fieldsetPartRefs = parts<typeof Fieldset>("fieldset");
export const fieldsetStyles = css`
  ${fieldsetPartRefs.root} {
    min-inline-size: 0;
    margin: 0;
    padding: 0;
    border: 0;
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.leading} ${uiTokens.type.sans};
  }
  ${fieldsetPartRefs.legend} {
    padding: 0;
    margin-bottom: ${uiTokens.space.group};
    font-weight: ${uiTokens.type.weight.semibold};
    overflow-wrap: anywhere;
  }
  ${fieldsetPartRefs.description} {
    margin: 0 0 ${uiTokens.space.section};
    color: ${uiTokens.ink.secondary};
  }
  ${fieldsetPartRefs.content} {
    display: grid;
    gap: ${uiTokens.space.section};
    min-width: 0;
  }
  ${fieldsetPartRefs.root}:disabled > ${fieldsetPartRefs.legend} {
    color: ${uiTokens.ink.tertiary};
  }
`;
