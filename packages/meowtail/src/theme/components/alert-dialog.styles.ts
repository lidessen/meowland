import { css, parts } from "meowcss/meowjsx";
import { selectorForPart } from "../selectors";
import { uiTokens } from "../tokens";
import type { AlertDialog } from "../../components/alert-dialog";
import type { Button } from "../../components/button";
const alert = parts<typeof AlertDialog>("alert-dialog");
const button = parts<typeof Button>("button");
const nonButton = `:where(:not(${selectorForPart(button.root)}))`;
const enabled = ':not(:disabled, [aria-disabled="true"])';
const disabled = ':is(:disabled, [aria-disabled="true"])';
export const alertDialogStyles = css`
  ${alert.content} {
    padding: ${uiTokens.space.panel};
  }
  ${alert.title} {
    margin: 0;
    font-family: ${uiTokens.type.display};
    font-size: ${uiTokens.type.title};
    font-weight: ${uiTokens.type.weight.display};
    letter-spacing: ${uiTokens.type.trackingTight};
    line-height: ${uiTokens.type.line.title};
    overflow-wrap: anywhere;
  }
  ${alert.description} {
    margin: ${uiTokens.space.group} 0 ${uiTokens.space.section};
    color: ${uiTokens.ink.secondary};
  }
  :where(${alert.action}${nonButton}, ${alert.cancel}${nonButton}) {
    min-height: ${uiTokens.control.regular};
    padding: 0 14px;
    border: 0;
    border-radius: ${uiTokens.radius.control};
    font: ${uiTokens.type.weight.medium} ${uiTokens.type.body} / ${uiTokens.type.line.body}
      ${uiTokens.type.sans};
    cursor: pointer;
  }
  ${alert.cancel}${nonButton} {
    border: ${uiTokens.line.width} solid ${uiTokens.line.control};
    background: transparent;
    color: ${uiTokens.ink.primary};
  }
  @media (hover: hover) {
    ${alert.cancel}${nonButton}:hover${enabled} {
      border-color: ${uiTokens.line.controlHover};
      background: ${uiTokens.state.hover};
    }
  }
  ${alert.cancel}${nonButton}:active${enabled} {
    background: ${uiTokens.state.active};
  }
  ${alert.action} {
    margin-inline-start: ${uiTokens.space.group};
  }
  ${alert.action}${nonButton} {
    background: ${uiTokens.action.primary};
    color: ${uiTokens.action.onPrimary};
  }
  @media (hover: hover) {
    ${alert.action}${nonButton}:hover${enabled} {
      background: ${uiTokens.action.primaryHover};
    }
  }
  ${alert.action}${nonButton}:active${enabled} {
    background: ${uiTokens.action.primaryHover};
    box-shadow: ${uiTokens.shadow.pressed};
  }
  ${alert.cancel}${nonButton}${disabled},
  ${alert.action}${nonButton}${disabled} {
    opacity: 0.5;
    cursor: not-allowed;
  }
  @media (pointer: coarse) {
    :where(${alert.action}, ${alert.cancel}) {
      min-height: ${uiTokens.control.large};
    }
  }
`;
