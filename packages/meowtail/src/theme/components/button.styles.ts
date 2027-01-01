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
:where(${buttonPartRefs.root}) svg {
  width: ${uiTokens.icon.size};
  height: ${uiTokens.icon.size};
  flex-shrink: 0;
}
${buttonPartRefs.root} {
  /* The icon sizes are square and quiet by default ink: the label is the accessible name only. */
  :is(${buttonOptions.when({ size: "icon" })}, ${buttonOptions.when({ size: "icon-small" })}, ${buttonOptions.when({ size: "icon-large" })}) {
    width: var(--btn-size, ${uiTokens.control.regular});
    min-width: var(--btn-size, ${uiTokens.control.regular});
    height: var(--btn-size, ${uiTokens.control.regular});
    min-height: var(--btn-size, ${uiTokens.control.regular});
    padding: 0;
    flex-shrink: 0;
  }
  :is(${buttonOptions.when({ variant: "quiet", tone: "neutral", size: "icon" })}, ${buttonOptions.when({ variant: "quiet", tone: "neutral", size: "icon-small" })}, ${buttonOptions.when({ variant: "quiet", tone: "neutral", size: "icon-large" })}) {
    color: ${uiTokens.ink.secondary};
  }
  ${buttonOptions.when({ variant: "solid" })} {
    background: ${uiTokens.action.primary};
    color: ${uiTokens.action.onPrimary};
    border: ${uiTokens.button.filledStroke} solid ${uiTokens.line.edge};
    box-shadow: ${uiTokens.shadow.filled};
    &:active:not(:disabled, [aria-disabled="true"], [data-disabled]) {
      box-shadow: ${uiTokens.button.filledPressed};
    }
    ${buttonOptions.when({ tone: "accent" })} {
      background: ${uiTokens.accent.base};
    }
    ${buttonOptions.when({ tone: "danger" })} {
      background: ${uiTokens.action.danger};
      color: ${uiTokens.action.onDanger};
    }
  }
  ${buttonOptions.when({ variant: "soft" })} {
    background: ${uiTokens.action.soft};
    ${buttonOptions.when({ tone: "accent" })} {
      background: ${uiTokens.accent.soft};
      color: ${uiTokens.accent.ink};
    }
    ${buttonOptions.when({ tone: "danger" })} {
      background: ${uiTokens.status.dangerSoft};
      color: ${uiTokens.status.danger};
    }
  }
  ${buttonOptions.when({ variant: "outline" })} {
    border: ${uiTokens.button.outlineStroke} solid ${uiTokens.line.edge};
    background: ${uiTokens.surface.raised};
    box-shadow: ${uiTokens.shadow.action};
    &:active:not(:disabled, [aria-disabled="true"], [data-disabled]) {
      box-shadow: ${uiTokens.button.outlinePressed};
    }
    ${buttonOptions.when({ tone: "accent" })} {
      border-color: ${uiTokens.accent.line};
    }
    ${buttonOptions.when({ tone: "danger" })} {
      border-color: color-mix(in srgb, ${uiTokens.status.danger} 40%, transparent);
    }
  }
  :is(${buttonOptions.when({ variant: "outline" })}, ${buttonOptions.when({ variant: "quiet" })}) {
    ${buttonOptions.when({ tone: "accent" })} {
      color: ${uiTokens.accent.ink};
    }
    ${buttonOptions.when({ tone: "danger" })} {
      color: ${uiTokens.status.danger};
    }
  }
  ${buttonOptions.when({ size: "small" })} {
    min-height: ${uiTokens.control.small};
    padding-inline: 10px;
    border-radius: ${uiTokens.radius.controlSmall};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
  }
  ${buttonOptions.when({ size: "large" })} {
    min-height: ${uiTokens.control.large};
    padding-inline: 20px;
  }
  ${buttonOptions.when({ size: "icon-small" })} {
    --btn-size: ${uiTokens.control.small};
    border-radius: ${uiTokens.radius.controlSmall};
  }
  ${buttonOptions.when({ size: "icon-large" })} {
    --btn-size: ${uiTokens.control.large};
  }
}
@media (hover: hover) {
  ${buttonPartRefs.root}:hover:not(:disabled, [aria-disabled="true"], [data-disabled]) {
    :is(${buttonOptions.when({ variant: "quiet", tone: "neutral", size: "icon" })}, ${buttonOptions.when({ variant: "quiet", tone: "neutral", size: "icon-small" })}, ${buttonOptions.when({ variant: "quiet", tone: "neutral", size: "icon-large" })}) {
      color: ${uiTokens.ink.primary};
    }
    ${buttonOptions.when({ variant: "solid" })} {
      ${buttonOptions.when({ tone: "neutral" })} {
        background: ${uiTokens.action.primaryHover};
      }
      ${buttonOptions.when({ tone: "accent" })} {
        background: color-mix(in srgb, ${uiTokens.accent.base} 88%, ${uiTokens.surface.canvas});
      }
      ${buttonOptions.when({ tone: "danger" })} {
        background: color-mix(in srgb, ${uiTokens.action.danger} 88%, ${uiTokens.ink.primary});
      }
    }
    ${buttonOptions.when({ variant: "soft" })} {
      ${buttonOptions.when({ tone: "neutral" })} {
        background: color-mix(in srgb, ${uiTokens.action.soft} 92%, ${uiTokens.ink.primary});
      }
      ${buttonOptions.when({ tone: "accent" })} {
        background: color-mix(in srgb, ${uiTokens.accent.base} 14%, ${uiTokens.accent.soft});
      }
      ${buttonOptions.when({ tone: "danger" })} {
        background: color-mix(in srgb, ${uiTokens.status.danger} 10%, ${uiTokens.status.dangerSoft});
      }
    }
    ${buttonOptions.when({ variant: "quiet" })} {
      background: ${uiTokens.state.hover};
      ${buttonOptions.when({ tone: "danger" })} {
        background: color-mix(in srgb, ${uiTokens.status.danger} 8%, transparent);
      }
    }
    ${buttonOptions.when({ variant: "outline" })} {
      background-image: linear-gradient(${uiTokens.state.hover}, ${uiTokens.state.hover});
      ${buttonOptions.when({ tone: "neutral" })} {
        border-color: ${uiTokens.line.controlHover};
      }
      ${buttonOptions.when({ tone: "accent" })} {
        border-color: color-mix(in srgb, ${uiTokens.accent.base} 52%, transparent);
      }
      ${buttonOptions.when({ tone: "danger" })} {
        border-color: color-mix(in srgb, ${uiTokens.status.danger} 56%, transparent);
      }
    }
  }
}
:where(${buttonPartRefs.root}):active:not(:disabled, [aria-disabled="true"], [data-disabled]) {
  &:where([${buttonOptions.attribute("variant")}="quiet"]) {
    background: ${uiTokens.state.active};
  }
  /* A momentary press adds a translucent fill step over the hover color, so filled and tinted
     actions stay distinguishable even without a label or a resting shadow. Colored tones tint
     in their hover direction so labels keep contrast and mouse down never reverses hover. */
  &:where([${buttonOptions.attribute("variant")}="outline"], [${buttonOptions.attribute("variant")}="soft"]) {
    background-image: linear-gradient(var(--btn-press, ${uiTokens.state.active}), var(--btn-press, ${uiTokens.state.active}));
  }
  &:where([${buttonOptions.attribute("variant")}="soft"][${buttonOptions.attribute("tone")}="accent"]) {
    --btn-press: color-mix(in srgb, ${uiTokens.accent.base} 8%, transparent);
  }
  &:where([${buttonOptions.attribute("variant")}="soft"][${buttonOptions.attribute("tone")}="danger"]) {
    --btn-press: color-mix(in srgb, ${uiTokens.status.danger} 6%, transparent);
  }
  &:where([${buttonOptions.attribute("variant")}="solid"]) {
    --btn-press: color-mix(in srgb, ${uiTokens.action.onPrimary} 12%, transparent);
    background-image: linear-gradient(var(--btn-press), var(--btn-press));
    &:where([${buttonOptions.attribute("tone")}="accent"], [${buttonOptions.attribute("tone")}="danger"]) {
      --btn-press: color-mix(in srgb, ${uiTokens.ink.primary} 12%, transparent);
    }
  }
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
${buttonPartRefs.root} svg {
  transition: transform ${uiTokens.motion.settle} ${uiTokens.motion.ease};
}
${buttonPartRefs.root}[aria-expanded="true"] svg:last-child {
  transform: rotate(180deg);
}
@media (prefers-reduced-motion: reduce) {
  :where(${buttonPartRefs.root}),
  ${buttonPartRefs.root} svg {
    transition: none;
  }
}
`;
