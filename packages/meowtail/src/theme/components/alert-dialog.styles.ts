import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { AlertDialog } from "../../components/alert-dialog";
const alert = parts<typeof AlertDialog>("alert-dialog");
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
  :where(${alert.action}, ${alert.cancel}) {
    min-height: ${uiTokens.control.regular};
    padding: 0 14px;
    border: 0;
    border-radius: ${uiTokens.radius.control};
    font: ${uiTokens.type.weight.medium} ${uiTokens.type.body} / ${uiTokens.type.line.body}
      ${uiTokens.type.sans};
    cursor: pointer;
  }
  ${alert.cancel} {
    border: ${uiTokens.line.width} solid ${uiTokens.line.control};
    background: transparent;
    color: ${uiTokens.ink.primary};
  }
  @media (hover: hover) {
    ${alert.cancel}:hover:not(:disabled) {
      border-color: ${uiTokens.line.controlHover};
      background: ${uiTokens.state.hover};
    }
  }
  ${alert.cancel}:active:not(:disabled) {
    background: ${uiTokens.state.active};
  }
  ${alert.cancel}:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  ${alert.action} {
    background: ${uiTokens.action.primary};
    color: ${uiTokens.action.onPrimary};
    margin-inline-start: ${uiTokens.space.group};
  }
  @media (hover: hover) {
    ${alert.action}:hover:not(:disabled) {
      background: ${uiTokens.action.primaryHover};
    }
  }
  ${alert.action}:active:not(:disabled) {
    background: ${uiTokens.action.primaryHover};
    box-shadow: ${uiTokens.shadow.pressed};
  }
  ${alert.action}:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }
  @media (pointer: coarse) {
    :where(${alert.action}, ${alert.cancel}) {
      min-height: ${uiTokens.control.large};
    }
  }
`;
