import { uiTokens } from "../tokens";
import { css, parts } from "meowcss/meowjsx";

import type { StatusDot } from "../../components/status-dot";
import { statusDotOptions } from "../../components/status-dot.options";
const statusDotPartRefs = parts<typeof StatusDot>("status-dot");
const root = statusDotPartRefs.root;

export const statusDotStyles = css`
  ${root} {
    position: relative;
    display: inline-block;
    flex: 0 0 auto;
    box-sizing: border-box;
    width: var(--status-dot-size, 8px);
    height: var(--status-dot-size, 8px);
    border-radius: 50%;
    corner-shape: round;
    background: transparent;
    border: 1.5px solid ${uiTokens.status.unknown};
  }
  ${root} {
    &[data-status="running"] {
      border: 0;
      background: ${uiTokens.accent.base};
      animation: meow-status-pulse ${uiTokens.motion.loop} infinite ${uiTokens.motion.ease};
    }
    &[data-status="success"] {
      border: 0;
      background: ${uiTokens.status.success};
    }
    &[data-status="returned"] {
      border-color: ${uiTokens.status.success};
    }
    &:is([data-status="waiting"], [data-status="warning"]) {
      border: 0;
      background: ${uiTokens.status.warning};
    }
    &[data-status="error"] {
      border: 0;
      background: ${uiTokens.status.danger};
    }
    &:is([data-status="queued"], [data-status="canceled"], [data-status="idle"]) {
      border: 0;
      background: ${uiTokens.status.unknown};
      opacity: 0.6;
    }
  }
  /* The ring leads a surface: connection or the header's current activity. */
  ${root}[data-halo="true"][data-status="running"]::after {
    content: "";
    position: absolute;
    inset: -3px;
    border-radius: 50%;
    corner-shape: round;
    background: ${uiTokens.accent.halo};
    animation: meow-status-pulse ${uiTokens.motion.loop} infinite ${uiTokens.motion.ease};
  }
  ${root}[data-halo="true"][data-status="running"] {
    animation: none;
  }
  ${root}[data-halo="true"][data-status="success"] {
    box-shadow: 0 0 0 3px color-mix(in srgb, ${uiTokens.status.success} 18%, transparent);
  }
  @keyframes meow-status-pulse {
    50% {
      opacity: 0.35;
    }
  }

  /* Glyph and step variants: the state is a shape, so a list of mixed states reads without color. The
     mark inside a filled glyph is cut out in the knockout color. */
  ${root}:is([${statusDotOptions.attribute("variant")}="glyph"], [${statusDotOptions.attribute("variant")}="step"]) {
    width: 14px;
    height: 14px;
    border: 1.5px solid ${uiTokens.status.unknown};
    background: transparent;
    opacity: 1;
    animation: none;
  }
  ${root}[${statusDotOptions.attribute("variant")}="step"] {
    width: 12px;
    height: 12px;
  }
  ${root}:is([${statusDotOptions.attribute("variant")}="glyph"], [${statusDotOptions.attribute("variant")}="step"])::after {
    content: "";
    position: absolute;
    inset: 2px;
    mask-position: center;
    mask-repeat: no-repeat;
    mask-size: contain;
  }
  ${root}:is([${statusDotOptions.attribute("variant")}="glyph"], [${statusDotOptions.attribute("variant")}="step"])[data-status="running"] {
    border: 2px solid ${uiTokens.accent.halo};
    border-top-color: ${uiTokens.accent.base};
    animation: meow-status-turn ${uiTokens.motion.loop} linear infinite;
  }
  ${root}:is([${statusDotOptions.attribute("variant")}="glyph"], [${statusDotOptions.attribute("variant")}="step"]):is([data-status="success"], :is([data-status="waiting"], [data-status="warning"]), [data-status="error"]) {
    border: 0;
  }
  ${root}:is([${statusDotOptions.attribute("variant")}="glyph"], [${statusDotOptions.attribute("variant")}="step"])[data-status="success"] {
    background: ${uiTokens.status.success};
  }
  ${root}:is([${statusDotOptions.attribute("variant")}="glyph"], [${statusDotOptions.attribute("variant")}="step"])[data-status="success"]::after {
    inset: 2.5px;
    background: ${uiTokens.surface.knockout};
    mask-image: ${uiTokens.glyph.check};
  }
  ${root}:is([${statusDotOptions.attribute("variant")}="glyph"], [${statusDotOptions.attribute("variant")}="step"])[data-status="returned"] {
    border-color: ${uiTokens.status.success};
  }
  ${root}:is([${statusDotOptions.attribute("variant")}="glyph"], [${statusDotOptions.attribute("variant")}="step"])[data-status="returned"]::after {
    background: ${uiTokens.status.success};
    mask-image: ${uiTokens.glyph.check};
  }
  ${root}:is([${statusDotOptions.attribute("variant")}="glyph"], [${statusDotOptions.attribute("variant")}="step"]):is([data-status="waiting"], [data-status="warning"]) {
    background: ${uiTokens.status.warning};
  }
  ${root}:is([${statusDotOptions.attribute("variant")}="glyph"], [${statusDotOptions.attribute("variant")}="step"]):is([data-status="waiting"], [data-status="warning"])::after {
    inset: 6px 3.5px;
    border-radius: ${uiTokens.radius.full};
    background: ${uiTokens.surface.knockout};
  }
  ${root}[${statusDotOptions.attribute("variant")}="step"]:is([data-status="waiting"], [data-status="warning"])::after {
    inset: 5px 3px;
  }
  ${root}:is([${statusDotOptions.attribute("variant")}="glyph"], [${statusDotOptions.attribute("variant")}="step"])[data-status="error"] {
    background: ${uiTokens.status.danger};
  }
  ${root}:is([${statusDotOptions.attribute("variant")}="glyph"], [${statusDotOptions.attribute("variant")}="step"])[data-status="error"]::after {
    inset: 2px;
    background: ${uiTokens.surface.knockout};
    mask-image: ${uiTokens.glyph.cross};
  }
  ${root}:is([${statusDotOptions.attribute("variant")}="glyph"], [${statusDotOptions.attribute("variant")}="step"]):is([data-status="queued"], [data-status="canceled"], [data-status="idle"]) {
    border-style: dashed;
  }
  @keyframes meow-status-turn {
    to {
      transform: rotate(360deg);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${root},
    ${root}::after {
      animation: none !important;
    }
  }
`;
