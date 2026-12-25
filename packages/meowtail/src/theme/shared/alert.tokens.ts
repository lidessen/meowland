import { defineTokens } from "meowcss";
import { alertOptions } from "../../components/alert.options";
import { uiTokens } from "../tokens";

export const alertTokens = defineTokens("alert", {
  accent: alertOptions.by.tone({
    neutral: `${uiTokens.ink.secondary}`,
    info: `${uiTokens.status.info}`,
    success: `${uiTokens.status.success}`,
    warning: `${uiTokens.status.warning}`,
    danger: `${uiTokens.status.danger}`,
  }),
});
