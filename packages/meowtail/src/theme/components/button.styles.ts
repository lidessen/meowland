import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { Button } from "../../components/button";
import type { IconButton } from "../../components/icon-button";
import { buttonOptions } from "../../components/button.options";
import { iconButtonOptions } from "../../components/icon-button.options";
import { ui } from "../utilities";
const buttonPartRefs = parts<typeof Button>("button");
const iconButtonPartRefs = parts<typeof IconButton>("icon-button");
export const buttonStyles = css`
/* Visual rules only. Low specificity leaves host layout composable. */
:where(${iconButtonPartRefs.root}, ${buttonPartRefs.root}) {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  min-height: ${uiTokens.control.regular};
  padding: 0 14px;
  border: 0;
  border-radius: ${uiTokens.radius.control};
  background: transparent;
  color: ${uiTokens.ink.primary};
  font: ${uiTokens.type.weight.medium} ${uiTokens.type.body} / ${uiTokens.type.line.body} ${uiTokens.type.sans};
  text-decoration: none;
  cursor: pointer;
  transition:
    background-color ${uiTokens.motion.response} ${uiTokens.motion.ease},
    border-color ${uiTokens.motion.response} ${uiTokens.motion.ease},
    box-shadow ${uiTokens.motion.settle} ${uiTokens.motion.ease},
    transform ${uiTokens.motion.response} ${uiTokens.motion.ease};
}
/* A press settles the action; themes can coordinate its offset with the resting lift. */
:where(${iconButtonPartRefs.root}):active:not(:disabled, [aria-disabled="true"]) {
  transform: translateY(0.5px);
}
:where(${buttonPartRefs.root}):active:not(:disabled, [aria-disabled="true"]) {
  transform: translateY(${uiTokens.button.pressOffset});
}
${iconButtonPartRefs.root} {
  width: ${uiTokens.control.regular};
  min-width: ${uiTokens.control.regular};
  height: ${uiTokens.control.regular};
  padding: 0;
  flex-shrink: 0;
  color: ${uiTokens.ink.secondary};
}
:where(${iconButtonPartRefs.root}, ${buttonPartRefs.root}) svg {
  width: ${uiTokens.icon.size};
  height: ${uiTokens.icon.size};
  flex-shrink: 0;
}
${buttonPartRefs.root} {
  ${buttonOptions.when({ variant: "primary" })} {
    background: ${uiTokens.action.primary};
    color: ${uiTokens.action.onPrimary};
    border: ${uiTokens.button.filledStroke} solid ${uiTokens.line.edge};
    box-shadow: ${uiTokens.shadow.filled};
    &:active:not(:disabled, [aria-disabled="true"]) {
      box-shadow: ${uiTokens.button.filledPressed};
    }
  }
}
${buttonPartRefs.root} {
  ${buttonOptions.when({ variant: "danger" })} {
    background: ${uiTokens.action.danger};
    color: ${uiTokens.action.onDanger};
    border: ${uiTokens.button.filledStroke} solid ${uiTokens.line.edge};
    box-shadow: ${uiTokens.shadow.filled};
    &:active:not(:disabled, [aria-disabled="true"]) {
      box-shadow: ${uiTokens.button.filledPressed};
    }
  }
}
${buttonPartRefs.root} {
  ${buttonOptions.when({ variant: "outline" })} {
    border: ${uiTokens.button.outlineStroke} solid ${uiTokens.line.edge};
    background: ${uiTokens.surface.raised};
    /* A one-pixel drop lifts the outline action off the page without a heavier border. */
    box-shadow: ${uiTokens.shadow.action};
    &:active:not(:disabled, [aria-disabled="true"]) {
      box-shadow: ${uiTokens.button.outlinePressed};
    }
  }
}
${buttonPartRefs.root} {
  ${buttonOptions.when({ variant: "accent" })} {
    background: ${uiTokens.accent.soft};
    color: ${uiTokens.accent.ink};
    font-weight: ${uiTokens.type.weight.medium};
  }
}
${buttonPartRefs.root} {
  ${buttonOptions.when({ variant: "stop" })} {
    color: ${uiTokens.status.danger};
  }
}
@media (hover: hover) {
  :where(
      ${iconButtonPartRefs.root},
      ${buttonPartRefs.root}[${buttonOptions.attribute("variant")}="quiet"],
      ${buttonPartRefs.root}[${buttonOptions.attribute("variant")}="outline"]
    ):hover:not(:disabled, [aria-disabled="true"]) {
    background: ${uiTokens.state.hover};
    color: ${uiTokens.ink.primary};
  }
  ${buttonPartRefs.root}[${buttonOptions.attribute("variant")}="primary"]:hover:not(:disabled, [aria-disabled="true"]) {
    background: ${uiTokens.action.primaryHover};
  }
  ${buttonPartRefs.root}[${buttonOptions.attribute("variant")}="danger"]:hover:not(:disabled, [aria-disabled="true"]) {
    background: color-mix(in srgb, ${uiTokens.action.danger} 88%, ${uiTokens.ink.primary});
  }
  ${buttonPartRefs.root}[${buttonOptions.attribute("variant")}="accent"]:hover:not(:disabled, [aria-disabled="true"]) {
    background: color-mix(in srgb, ${uiTokens.accent.base} 14%, ${uiTokens.accent.soft});
  }
  ${buttonPartRefs.root}[${buttonOptions.attribute("variant")}="stop"]:hover:not(:disabled, [aria-disabled="true"]) {
    background: color-mix(in srgb, ${uiTokens.status.danger} 8%, transparent);
  }
}
:where(${iconButtonPartRefs.root}, ${buttonPartRefs.root}[${buttonOptions.attribute("variant")}="quiet"], ${buttonPartRefs.root}[${buttonOptions.attribute("variant")}="outline"]):active:not(:disabled, [aria-disabled="true"]) {
  background: ${uiTokens.state.active};
}
:where(${iconButtonPartRefs.root}, ${buttonPartRefs.root}):focus-visible {
  ${ui.focus.ring}
}
:where(${iconButtonPartRefs.root}, ${buttonPartRefs.root}):is(:disabled, [aria-disabled="true"]) {
  cursor: not-allowed;
  opacity: 0.4;
}
${buttonPartRefs.root}:is(:disabled, [aria-disabled="true"]) {
  box-shadow: none;
}
${buttonPartRefs.root} {
  ${buttonOptions.when({ size: "small" })} {
    min-height: ${uiTokens.control.small};
    padding-inline: 10px;
    border-radius: ${uiTokens.radius.controlSmall};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
  }
}
${buttonPartRefs.root} {
  ${buttonOptions.when({ size: "large" })} {
    min-height: ${uiTokens.control.large};
    padding-inline: 20px;
  }
}
${iconButtonPartRefs.root} {
  ${iconButtonOptions.when({ size: "small" })} {
    width: ${uiTokens.control.small};
    min-width: ${uiTokens.control.small};
    height: ${uiTokens.control.small};
    min-height: ${uiTokens.control.small};
    border-radius: ${uiTokens.radius.controlSmall};
  }
}
${iconButtonPartRefs.root} {
  ${iconButtonOptions.when({ size: "large" })} {
    width: ${uiTokens.control.large};
    min-width: ${uiTokens.control.large};
    height: ${uiTokens.control.large};
    min-height: ${uiTokens.control.large};
  }
}
${buttonPartRefs.root} svg {
  transition: transform ${uiTokens.motion.settle} ${uiTokens.motion.ease};
}
${buttonPartRefs.root}[aria-expanded="true"] svg:last-child {
  transform: rotate(180deg);
}
@media (prefers-reduced-motion: reduce) {
  :where(${iconButtonPartRefs.root}, ${buttonPartRefs.root}) {
    transition: none;
  }
  ${buttonPartRefs.root} svg {
    transition: none;
  }
}
`;
