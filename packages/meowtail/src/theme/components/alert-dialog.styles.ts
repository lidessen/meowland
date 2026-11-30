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
    font-size: ${uiTokens.type.title};
    font-weight: ${uiTokens.type.weight.medium};
    line-height: ${uiTokens.type.line.body};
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
    background: transparent;
    color: ${uiTokens.ink.primary};
  }
  ${alert.action} {
    background: ${uiTokens.action.primary};
    color: ${uiTokens.action.onPrimary};
    margin-inline-start: ${uiTokens.space.group};
  }
  ${alert.action}:disabled {
    opacity: 0.5;
    cursor: default;
  }
`;
