import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Kbd } from "../../components/kbd";
import { kbdOptions } from "../../components/kbd.options";
const kbdPartRefs = parts<typeof Kbd>("kbd");
export const kbdStyles = css`
  ${kbdPartRefs.root} {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: ${uiTokens.ink.tertiary};
    font: ${uiTokens.type.caption} / ${uiTokens.type.line.micro} ${uiTokens.type.sans};
    white-space: nowrap;
    flex: none;
  }
  ${kbdPartRefs.key} {
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    font: inherit;
  }
  ${kbdPartRefs.root}${kbdOptions.when({ variant: "tooltip" })} {
    color: inherit;
    font-size: ${uiTokens.type.micro};
    line-height: ${uiTokens.type.line.micro};
    gap: 2px;
  }
  ${kbdPartRefs.root}${kbdOptions.when({ variant: "tooltip" })} ${kbdPartRefs.key}:not([data-separator]) {
    min-width: 16px;
    height: 16px;
    padding: 0 2px;
    border-radius: ${uiTokens.radius.xs};
    /* The key carries its own inverse ink so it stays legible outside a tooltip. */
    color: ${uiTokens.inverse.ink};
    background: color-mix(in srgb, ${uiTokens.inverse.surface}, ${uiTokens.inverse.ink} 18%);
  }
`;
