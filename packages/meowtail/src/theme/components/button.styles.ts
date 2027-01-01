import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { Button } from "../../components/button";
import { buttonOptions } from "../../components/button.options";
import { ui } from "../utilities";
const buttonPartRefs = parts<typeof Button>("button");
export const buttonStyles = css`
/* Visual rules only. Low specificity leaves host layout composable. */
:where(${buttonPartRefs.root}) {
  box-sizing: border-box;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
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
    color ${uiTokens.motion.response} ${uiTokens.motion.ease},
    box-shadow ${uiTokens.motion.settle} ${uiTokens.motion.ease},
    transform ${uiTokens.motion.response} ${uiTokens.motion.ease};
}
/* A press settles the action; themes can coordinate its offset with the resting lift. */
:where(${buttonPartRefs.root}):active:not(:disabled, [aria-disabled="true"], [data-disabled]) {
  transform: translateY(${uiTokens.button.pressOffset});
}
/* The icon sizes are square and quiet by default ink: the label is the accessible name only. */
${buttonPartRefs.root} {
  :is(${buttonOptions.when({ size: "icon" })}, ${buttonOptions.when({ size: "icon-small" })}, ${buttonOptions.when({ size: "icon-large" })}) {
    width: ${uiTokens.control.regular};
    min-width: ${uiTokens.control.regular};
    height: ${uiTokens.control.regular};
    padding: 0;
    flex-shrink: 0;
  }
  :is(${buttonOptions.when({ variant: "quiet", tone: "neutral", size: "icon" })}, ${buttonOptions.when({ variant: "quiet", tone: "neutral", size: "icon-small" })}, ${buttonOptions.when({ variant: "quiet", tone: "neutral", size: "icon-large" })}) {
    color: ${uiTokens.ink.secondary};
  }
}
:where(${buttonPartRefs.root}) svg {
  width: ${uiTokens.icon.size};
  height: ${uiTokens.icon.size};
  flex-shrink: 0;
}
${buttonPartRefs.root} {
  ${buttonOptions.when({ variant: "solid" })} {
    background: ${uiTokens.action.primary};
    color: ${uiTokens.action.onPrimary};
    border: ${uiTokens.button.filledStroke} solid ${uiTokens.line.edge};
    box-shadow: ${uiTokens.shadow.filled};
    &:active:not(:disabled, [aria-disabled="true"], [data-disabled]) {
      box-shadow: ${uiTokens.button.filledPressed};
    }
  }
  ${buttonOptions.when({ variant: "solid", tone: "accent" })} {
    background: ${uiTokens.accent.base};
  }
  ${buttonOptions.when({ variant: "solid", tone: "danger" })} {
    background: ${uiTokens.action.danger};
    color: ${uiTokens.action.onDanger};
  }
  ${buttonOptions.when({ variant: "soft" })} {
    background: ${uiTokens.action.soft};
  }
  ${buttonOptions.when({ variant: "soft", tone: "accent" })} {
    background: ${uiTokens.accent.soft};
    color: ${uiTokens.accent.ink};
  }
  ${buttonOptions.when({ variant: "soft", tone: "danger" })} {
    background: ${uiTokens.status.dangerSoft};
    color: ${uiTokens.status.danger};
  }
  ${buttonOptions.when({ variant: "outline" })} {
    border: ${uiTokens.button.outlineStroke} solid ${uiTokens.line.edge};
    background: ${uiTokens.surface.raised};
    box-shadow: ${uiTokens.shadow.action};
    &:active:not(:disabled, [aria-disabled="true"], [data-disabled]) {
      box-shadow: ${uiTokens.button.outlinePressed};
    }
  }
  ${buttonOptions.when({ variant: "outline", tone: "accent" })} {
    border-color: ${uiTokens.accent.line};
  }
  ${buttonOptions.when({ variant: "outline", tone: "danger" })} {
    border-color: color-mix(in srgb, ${uiTokens.status.danger} 40%, transparent);
  }
  :is(${buttonOptions.when({ variant: "outline", tone: "accent" })}, ${buttonOptions.when({ variant: "quiet", tone: "accent" })}) {
    color: ${uiTokens.accent.ink};
  }
  :is(${buttonOptions.when({ variant: "outline", tone: "danger" })}, ${buttonOptions.when({ variant: "quiet", tone: "danger" })}) {
    color: ${uiTokens.status.danger};
  }
}
@media (hover: hover) {
  ${buttonPartRefs.root}:is(${buttonOptions.when({ variant: "quiet", tone: "neutral", size: "icon" })}, ${buttonOptions.when({ variant: "quiet", tone: "neutral", size: "icon-small" })}, ${buttonOptions.when({ variant: "quiet", tone: "neutral", size: "icon-large" })}):hover:not(:disabled, [aria-disabled="true"], [data-disabled]) {
    color: ${uiTokens.ink.primary};
  }
  ${buttonPartRefs.root} {
    ${buttonOptions.when({ variant: "solid", tone: "neutral" })}:hover:not(:disabled, [aria-disabled="true"], [data-disabled]) {
      background: ${uiTokens.action.primaryHover};
    }
    ${buttonOptions.when({ variant: "solid", tone: "accent" })}:hover:not(:disabled, [aria-disabled="true"], [data-disabled]) {
      background: color-mix(in srgb, ${uiTokens.accent.base} 88%, ${uiTokens.surface.canvas});
    }
    ${buttonOptions.when({ variant: "solid", tone: "danger" })}:hover:not(:disabled, [aria-disabled="true"], [data-disabled]) {
      background: color-mix(in srgb, ${uiTokens.action.danger} 88%, ${uiTokens.ink.primary});
    }
    ${buttonOptions.when({ variant: "soft", tone: "neutral" })}:hover:not(:disabled, [aria-disabled="true"], [data-disabled]) {
      background: color-mix(in srgb, ${uiTokens.action.soft} 92%, ${uiTokens.ink.primary});
    }
    ${buttonOptions.when({ variant: "soft", tone: "accent" })}:hover:not(:disabled, [aria-disabled="true"], [data-disabled]) {
      background: color-mix(in srgb, ${uiTokens.accent.base} 14%, ${uiTokens.accent.soft});
    }
    ${buttonOptions.when({ variant: "soft", tone: "danger" })}:hover:not(:disabled, [aria-disabled="true"], [data-disabled]) {
      background: color-mix(in srgb, ${uiTokens.status.danger} 10%, ${uiTokens.status.dangerSoft});
    }
    ${buttonOptions.when({ variant: "quiet" })}:hover:not(:disabled, [aria-disabled="true"], [data-disabled]) {
      background: ${uiTokens.state.hover};
    }
    ${buttonOptions.when({ variant: "outline" })}:hover:not(:disabled, [aria-disabled="true"], [data-disabled]) {
      background-image: linear-gradient(${uiTokens.state.hover}, ${uiTokens.state.hover});
    }
    ${buttonOptions.when({ variant: "outline", tone: "neutral" })}:hover:not(:disabled, [aria-disabled="true"], [data-disabled]) {
      border-color: ${uiTokens.line.controlHover};
    }
    ${buttonOptions.when({ variant: "outline", tone: "accent" })}:hover:not(:disabled, [aria-disabled="true"], [data-disabled]) {
      border-color: color-mix(in srgb, ${uiTokens.accent.base} 52%, transparent);
    }
    ${buttonOptions.when({ variant: "outline", tone: "danger" })}:hover:not(:disabled, [aria-disabled="true"], [data-disabled]) {
      border-color: color-mix(in srgb, ${uiTokens.status.danger} 56%, transparent);
    }
    ${buttonOptions.when({ variant: "quiet", tone: "danger" })}:hover:not(:disabled, [aria-disabled="true"], [data-disabled]) {
      background: color-mix(in srgb, ${uiTokens.status.danger} 8%, transparent);
    }
  }
}
:where(${buttonPartRefs.root}[${buttonOptions.attribute("variant")}="quiet"]):active:not(:disabled, [aria-disabled="true"], [data-disabled]) {
  background: ${uiTokens.state.active};
}
:where(${buttonPartRefs.root}[${buttonOptions.attribute("variant")}="outline"]):active:not(:disabled, [aria-disabled="true"], [data-disabled]) {
  background-image: linear-gradient(${uiTokens.state.active}, ${uiTokens.state.active});
}
/* A momentary press adds a translucent fill step over the hover color, so filled and tinted
   actions stay distinguishable even without a label or a resting shadow. Colored tones tint
   in their hover direction so labels keep contrast and mouse down never reverses hover. */
:where(${buttonPartRefs.root}[${buttonOptions.attribute("variant")}="soft"]):active:not(:disabled, [aria-disabled="true"], [data-disabled]) {
  background-image: linear-gradient(${uiTokens.state.active}, ${uiTokens.state.active});
}
:where(${buttonPartRefs.root}[${buttonOptions.attribute("variant")}="soft"][${buttonOptions.attribute("tone")}="accent"]):active:not(:disabled, [aria-disabled="true"], [data-disabled]) {
  background-image: linear-gradient(
    color-mix(in srgb, ${uiTokens.accent.base} 8%, transparent),
    color-mix(in srgb, ${uiTokens.accent.base} 8%, transparent)
  );
}
:where(${buttonPartRefs.root}[${buttonOptions.attribute("variant")}="soft"][${buttonOptions.attribute("tone")}="danger"]):active:not(:disabled, [aria-disabled="true"], [data-disabled]) {
  background-image: linear-gradient(
    color-mix(in srgb, ${uiTokens.status.danger} 6%, transparent),
    color-mix(in srgb, ${uiTokens.status.danger} 6%, transparent)
  );
}
:where(${buttonPartRefs.root}[${buttonOptions.attribute("variant")}="solid"]):active:not(:disabled, [aria-disabled="true"], [data-disabled]) {
  background-image: linear-gradient(
    color-mix(in srgb, ${uiTokens.action.onPrimary} 12%, transparent),
    color-mix(in srgb, ${uiTokens.action.onPrimary} 12%, transparent)
  );
}
:where(${buttonPartRefs.root}[${buttonOptions.attribute("variant")}="solid"][${buttonOptions.attribute("tone")}="accent"]):active:not(:disabled, [aria-disabled="true"], [data-disabled]),
:where(${buttonPartRefs.root}[${buttonOptions.attribute("variant")}="solid"][${buttonOptions.attribute("tone")}="danger"]):active:not(:disabled, [aria-disabled="true"], [data-disabled]) {
  background-image: linear-gradient(
    color-mix(in srgb, ${uiTokens.ink.primary} 12%, transparent),
    color-mix(in srgb, ${uiTokens.ink.primary} 12%, transparent)
  );
}
:where(${buttonPartRefs.root}):focus-visible {
  ${ui.focus.ring}
}
:where(${buttonPartRefs.root}):is(:disabled, [aria-disabled="true"], [data-disabled]) {
  cursor: not-allowed;
  opacity: 0.48;
}
${buttonPartRefs.root}:is(:disabled, [aria-disabled="true"], [data-disabled]) {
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
${buttonPartRefs.root} {
  ${buttonOptions.when({ size: "icon-small" })} {
    width: ${uiTokens.control.small};
    min-width: ${uiTokens.control.small};
    height: ${uiTokens.control.small};
    min-height: ${uiTokens.control.small};
    padding: 0;
    border-radius: ${uiTokens.radius.controlSmall};
  }
}
${buttonPartRefs.root} {
  ${buttonOptions.when({ size: "icon-large" })} {
    width: ${uiTokens.control.large};
    min-width: ${uiTokens.control.large};
    height: ${uiTokens.control.large};
    min-height: ${uiTokens.control.large};
    padding: 0;
  }
}
${buttonPartRefs.root} svg {
  transition: transform ${uiTokens.motion.settle} ${uiTokens.motion.ease};
}
${buttonPartRefs.root}[aria-expanded="true"] svg:last-child {
  transform: rotate(180deg);
}
@media (prefers-reduced-motion: reduce) {
  :where(${buttonPartRefs.root}) {
    transition: none;
  }
  ${buttonPartRefs.root} svg {
    transition: none;
  }
}
`;
