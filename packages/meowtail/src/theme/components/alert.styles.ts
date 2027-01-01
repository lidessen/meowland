import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { alertTokens } from "../shared/alert.tokens";

import type { Alert } from "../../components/alert";
import { alertOptions } from "../../components/alert.options";
const alertPartRefs = parts<typeof Alert>("alert");
export const alertStyles = css`
  ${alertPartRefs.root} {
    display: grid;
    /* One shrinkable column: a code excerpt or long token in the body scrolls or wraps inside the
       alert instead of widening it past its container. */
    grid-template-columns: minmax(0, 1fr);
    /* Title and body read as one statement; actions keep a group gap. */
    gap: 4px;
    padding: 14px 16px;
    /* A tinted hairline over transparency stays light on any surface, instead
       of stacking the tone on top of the general border ink. */
    border: 1px solid color-mix(in srgb, ${alertTokens.accent} 20%, transparent);
    border-radius: ${uiTokens.radius.card};
    background: color-mix(in srgb, ${alertTokens.accent} 6%, ${uiTokens.surface.knockout});
    color: ${uiTokens.ink.primary};
    overflow-wrap: anywhere;
    font-family: ${uiTokens.type.sans};
    font-size: ${uiTokens.type.body};
  }
  ${alertPartRefs.title} {
    font-weight: ${uiTokens.type.weight.semibold};
  }
  ${alertPartRefs.description} {
    min-width: 0;
    line-height: ${uiTokens.type.leading};
  }
  ${alertPartRefs.icon} {
    display: inline-flex;
    align-items: center;
    flex: none;
    color: ${alertTokens.accent};
  }
  ${alertPartRefs.actions} {
    display: flex;
    flex-wrap: wrap;
    gap: ${uiTokens.space.group};
    margin-top: 4px;
  }

  /* A page notice is one compact line with an optional end action; the block
     alert keeps the title/body/action stack for outcomes that need reading. */
  ${alertPartRefs.root}[${alertOptions.attribute("layout")}="bar"] {
    display: flex;
    align-items: center;
    gap: ${uiTokens.space.group};
    min-height: ${uiTokens.control.regular};
    padding: 6px 8px 6px 12px;
    border-radius: ${uiTokens.radius.md};
    font-size: ${uiTokens.type.label};
    line-height: ${uiTokens.type.line.label};
  }
  ${alertPartRefs.root}[${alertOptions.attribute("layout")}="bar"]:not(:has(> ${alertPartRefs.icon}))::before {
    content: "";
    width: 8px;
    height: 8px;
    flex: none;
    border-radius: ${uiTokens.radius.full};
    corner-shape: round;
    background: ${alertTokens.accent};
  }
  ${alertPartRefs.root}[${alertOptions.attribute("layout")}="bar"][${alertOptions.attribute("marker")}="none"]::before {
    content: none;
  }
  ${alertPartRefs.root}[${alertOptions.attribute("layout")}="bar"] ${alertPartRefs.title} {
    flex: none;
  }
  ${alertPartRefs.root}[${alertOptions.attribute("layout")}="bar"] ${alertPartRefs.description} {
    flex: 1;
    min-width: 0;
    line-height: ${uiTokens.type.line.label};
  }
  ${alertPartRefs.root}[${alertOptions.attribute("layout")}="bar"] ${alertPartRefs.actions} {
    flex: none;
    margin-top: 0;
    margin-inline-start: auto;
    flex-wrap: nowrap;
  }

  @media (pointer: coarse) {
    ${alertPartRefs.root}[${alertOptions.attribute("layout")}="bar"] ${alertPartRefs.actions} > * {
      min-width: 44px;
      min-height: 44px;
    }
  }
`;
