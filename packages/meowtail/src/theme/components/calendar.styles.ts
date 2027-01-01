import { css, parts } from "meowcss/meowjsx";
import type { Calendar } from "../../components/calendar";
import { uiTokens } from "../tokens";
import { ui } from "../utilities";

const calendar = parts<typeof Calendar>("calendar");
export const calendarStyles = css`
  ${calendar.root} {
    min-inline-size: 0;
    inline-size: 100%;
    max-inline-size: 30rem;
    ${ui.text.body}
  }
  ${calendar.header} {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    gap: ${uiTokens.space.group};
    margin-block-end: ${uiTokens.space.group};
  }
  ${calendar.title} {
    font-weight: ${uiTokens.type.weight.semibold};
  }
  ${calendar.actions} {
    display: flex;
    align-items: center;
    gap: 2px;
  }
  ${calendar.previous}, ${calendar.today}, ${calendar.next} {
    display: inline-grid;
    place-items: center;
    min-inline-size: ${uiTokens.control.regular};
    min-block-size: ${uiTokens.control.regular};
    padding-inline: 6px;
    border: 0;
    border-radius: ${uiTokens.radius.control};
    background: transparent;
    color: ${uiTokens.ink.primary};
    font: inherit;
    ${ui.interactive.flat}
    &[aria-disabled="true"] {
      color: ${uiTokens.ink.tertiary};
      cursor: default;
    }
    & svg {
      width: ${uiTokens.icon.size};
      height: ${uiTokens.icon.size};
    }
  }
  ${calendar.previous}:dir(rtl) svg, ${calendar.next}:dir(rtl) svg {
    transform: scaleX(-1);
  }
  ${calendar.grid} {
    inline-size: 100%;
    table-layout: fixed;
    border-spacing: 2px;
  }
  ${calendar.weekday} {
    padding-block: 4px;
    overflow: hidden;
    text-overflow: ellipsis;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
    font-weight: ${uiTokens.type.weight.medium};
  }
  ${calendar.day} {
    height: ${uiTokens.control.regular};
    box-sizing: border-box;
    padding: 3px;
    border: ${uiTokens.line.width} solid transparent;
    border-radius: ${uiTokens.radius.control};
    text-align: center;
    font-variant-numeric: tabular-nums;
    cursor: pointer;
    @media (hover: hover) {
      &:hover:not([data-disabled]) {
        background: ${uiTokens.state.hover};
      }
    }
    &[data-selected] {
      background: ${uiTokens.accent.selected};
      border-color: ${uiTokens.accent.line};
      font-weight: ${uiTokens.type.weight.semibold};
    }
    &[data-disabled] {
      color: ${uiTokens.ink.tertiary};
      text-decoration: line-through;
      cursor: default;
    }
    &:focus-visible {
      outline: 2px solid ${uiTokens.state.focus};
      outline-offset: -2px;
    }
  }
  ${calendar.day}[data-today] ${calendar.number} {
    text-decoration: underline;
    text-underline-offset: 0.2em;
  }
  ${calendar.summary} {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.micro};
    overflow-wrap: anywhere;
  }
  ${calendar.grid} + * {
    margin-block-start: ${uiTokens.space.section};
  }
  @media (pointer: coarse) {
    ${calendar.previous}, ${calendar.today}, ${calendar.next} {
      min-inline-size: ${uiTokens.control.large};
      min-block-size: ${uiTokens.control.large};
    }
    ${calendar.day} {
      height: ${uiTokens.control.large};
    }
  }
`;
