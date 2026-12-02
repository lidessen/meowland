import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Sources } from "../../components/sources";
import { sourcesOptions } from "../../components/sources.options";
const sourcesPartRefs = parts<typeof Sources>("sources");
const listVariant = `[${sourcesOptions.attribute("variant")}="list"]`;
export const sourcesStyles = css`
  ${sourcesPartRefs.root}${listVariant} {
    min-width: 0;
    padding: 12px 14px;
    border-radius: ${uiTokens.radius.card};
    background: ${uiTokens.surface.fill};
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.line.bodyCompact} ${uiTokens.type.sans};
  }
  ${sourcesPartRefs.answer} {
    white-space: pre-wrap;
    overflow-wrap: anywhere;
    margin-bottom: 8px;
  }
  ${sourcesPartRefs.root}${listVariant} > ${sourcesPartRefs.list} {
    display: flex;
    flex-direction: column;
    gap: 10px;
    margin: 0;
    padding-inline-start: 2.5em;
    max-height: 320px;
    overflow: auto;
  }
  ${sourcesPartRefs.root}${listVariant} ${sourcesPartRefs.link} {
    color: ${uiTokens.status.info};
    font-weight: ${uiTokens.type.weight.medium};
    text-decoration: none;
    overflow-wrap: anywhere;
  }
  ${sourcesPartRefs.root}${listVariant} ${sourcesPartRefs.link}:hover {
    text-decoration: underline dotted;
    text-underline-offset: 3px;
  }
  ${sourcesPartRefs.root}${listVariant} ${sourcesPartRefs.description} {
    margin-top: 2px;
    color: ${uiTokens.ink.secondary};
    font: ${uiTokens.type.label} / ${uiTokens.type.line.label} ${uiTokens.type.sans};
    overflow-wrap: anywhere;
  }
  ${sourcesPartRefs.root}${listVariant} ${sourcesPartRefs.meta} {
    margin-top: 4px;
    color: ${uiTokens.ink.tertiary};
    font: ${uiTokens.type.caption} / ${uiTokens.type.line.caption} ${uiTokens.type.sans};
  }
`;
