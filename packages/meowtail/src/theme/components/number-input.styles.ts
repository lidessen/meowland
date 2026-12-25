import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { NumberInput } from "../../components/number-input";
import { ui } from "../utilities";
import { selectorForPart } from "../selectors";
const numberInputPartRefs = parts<typeof NumberInput>("number-input");
const root = numberInputPartRefs.root;
const control = numberInputPartRefs.control;
const stepper = `:where(${selectorForPart(numberInputPartRefs.decrement)}, ${selectorForPart(numberInputPartRefs.increment)})`;

export const numberInputStyles = css`
  /* Surface, height and states come from the shared field surface. The
     steppers are compact buttons inset by the remaining height. */
  ${root} {
    display: inline-flex;
    align-items: center;
    width: max-content;
    max-width: 100%;
    padding: 0
      max(
        ${uiTokens.line.width},
        calc((${uiTokens.control.regular} - ${uiTokens.control.small}) / 2 - ${uiTokens.line.width})
      );
  }
  ${control} {
    appearance: textfield;
    box-sizing: border-box;
    flex: 1 1 4.5rem;
    width: 4.5rem;
    min-width: 0;
    align-self: stretch;
    padding: 0 2px;
    border: 0;
    background: transparent;
    color: inherit;
    font: inherit;
    font-variant-numeric: tabular-nums;
    text-align: center;
    outline: none;
  }
  ${control}::placeholder {
    color: ${uiTokens.ink.secondary};
  }
  ${control}:disabled {
    opacity: 1;
    cursor: not-allowed;
  }
  ${control}::-webkit-inner-spin-button,
  ${control}::-webkit-outer-spin-button {
    -webkit-appearance: none;
    margin: 0;
  }
  ${stepper} {
    appearance: none;
    box-sizing: border-box;
    display: inline-flex;
    align-items: center;
    justify-content: center;
    flex: 0 0 auto;
    width: ${uiTokens.control.small};
    height: ${uiTokens.control.small};
    margin: 0;
    padding: 0;
    border: 0;
    border-radius: ${uiTokens.radius.controlSmall};
    background: transparent;
    color: ${uiTokens.ink.secondary};
    font: inherit;
    line-height: 0;
    cursor: pointer;
    transition:
      color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      background-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${stepper} svg {
    display: block;
    width: ${uiTokens.icon.size};
    height: ${uiTokens.icon.size};
  }
  @media (hover: hover) {
    ${stepper}:hover:not(:disabled) {
      color: ${uiTokens.ink.primary};
      background: ${uiTokens.state.hover};
    }
  }
  ${stepper}:active:not(:disabled) {
    color: ${uiTokens.ink.primary};
    background: ${uiTokens.state.active};
  }
  ${stepper}:focus-visible {
    ${ui.focus.inset}
  }
  ${root}:has(${control}:disabled) ${stepper},
  ${stepper}:disabled {
    cursor: not-allowed;
    color: color-mix(in srgb, ${uiTokens.ink.secondary} 45%, transparent);
  }
  @media (pointer: coarse) {
    ${root} {
      padding-inline: 0;
    }
    ${stepper} {
      width: ${uiTokens.control.large};
      height: ${uiTokens.control.large};
      margin-block: calc(-1 * ${uiTokens.line.width});
      padding: ${uiTokens.line.width};
      background-clip: content-box;
    }
  }
  @media (forced-colors: active) {
    ${stepper}:disabled {
      color: GrayText;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${stepper} {
      transition: none;
    }
  }
`;
