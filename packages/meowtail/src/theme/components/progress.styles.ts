import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Progress } from "../../components/progress";
import { progressOptions } from "../../components/progress.options";
const progressPartRefs = parts<typeof Progress>("progress");
const root = progressPartRefs.root;
const bar = progressPartRefs.bar;
const native = `progress[data-meowui-part="progress/bar"]`;

export const progressStyles = css`
  ${root} {
    position: relative;
    display: block;
    box-sizing: border-box;
    width: 100%;
    min-width: 0;
    height: 6px;
    overflow: hidden;
    border-radius: ${uiTokens.radius.full};
    corner-shape: round;
    background: ${uiTokens.surface.fill};
  }
  ${bar} {
    display: block;
    box-sizing: border-box;
    width: 100%;
    height: 100%;
    border: 0;
    border-radius: inherit;
    background: transparent;
    accent-color: ${uiTokens.accent.base};
    vertical-align: middle;
  }
  ${native}::-webkit-progress-bar {
    background: ${uiTokens.surface.fill};
    border-radius: inherit;
  }
  ${native}::-webkit-progress-value {
    background: ${uiTokens.accent.base};
    border-radius: inherit;
  }
  ${native}::-moz-progress-bar {
    background: ${uiTokens.accent.base};
    border-radius: inherit;
  }
  ${native}:not([value]) {
    opacity: 0;
  }
  ${root}:has(${bar}:not([value]))::after {
    content: "";
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    width: 36%;
    border-radius: inherit;
    background: ${uiTokens.accent.base};
    animation: ui-progress-indeterminate ${uiTokens.motion.loop} ${uiTokens.motion.ease} infinite;
  }
  @keyframes ui-progress-indeterminate {
    0% {
      inset-inline-start: -36%;
    }
    100% {
      inset-inline-start: 100%;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${root}:has(${bar}:not([value]))::after {
      animation: none;
      inset-inline-start: 32%;
    }
  }
  /* Tones: an amount near or past its limit takes the status ink instead of the accent. */
  ${root}[${progressOptions.attribute("tone")}="warning"] ${native}::-webkit-progress-value {
    background: ${uiTokens.status.warning};
  }
  ${root}[${progressOptions.attribute("tone")}="warning"] ${native}::-moz-progress-bar {
    background: ${uiTokens.status.warning};
  }
  ${root}[${progressOptions.attribute("tone")}="danger"] ${native}::-webkit-progress-value {
    background: ${uiTokens.status.danger};
  }
  ${root}[${progressOptions.attribute("tone")}="danger"] ${native}::-moz-progress-bar {
    background: ${uiTokens.status.danger};
  }
  ${progressPartRefs.center} {
    display: none;
  }
  /* Ring: the share fills clockwise from the top; the native element stays for assistive
     technology and the middle shows the host's value. */
  ${root}[${progressOptions.attribute("shape")}="ring"] {
    --progress-ink: ${uiTokens.accent.base};
    display: grid;
    place-items: center;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    background: transparent;
  }
  ${root}[${progressOptions.attribute("shape")}="ring"]::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 50%;
    background: conic-gradient(
      var(--progress-ink) calc(var(--progress-share) * 360deg),
      ${uiTokens.surface.fill} 0
    );
    mask: radial-gradient(
      farthest-side,
      transparent calc(100% - 6px),
      currentColor calc(100% - 6px)
    );
  }
  ${root}[${progressOptions.attribute("shape")}="ring"] ${progressPartRefs.center} {
    position: relative;
    display: block;
    color: ${uiTokens.ink.primary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
    font-weight: ${uiTokens.type.weight.semibold};
    font-variant-numeric: tabular-nums;
  }
  ${root}[${progressOptions.attribute("shape")}="ring"][${progressOptions.attribute("tone")}="warning"] {
    --progress-ink: ${uiTokens.status.warning};
  }
  ${root}[${progressOptions.attribute("shape")}="ring"][${progressOptions.attribute("tone")}="danger"] {
    --progress-ink: ${uiTokens.status.danger};
  }
  ${root}[${progressOptions.attribute("shape")}="ring"] ${bar} {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }
`;
