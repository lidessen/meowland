import { css, parts } from "meowcss/meowjsx";
import { selectorForPart } from "../selectors";
import { uiTokens } from "../tokens";

import type { Progress } from "../../components/progress";
import { progressOptions } from "../../components/progress.options";
const progressPartRefs = parts<typeof Progress>("progress");
const root = selectorForPart(progressPartRefs.root);
const bar = selectorForPart(progressPartRefs.bar);
const native = `progress[data-slot="progress-bar"]`;
const ring = `${root}[${progressOptions.attribute("shape")}="ring"]`;
const indeterminateBar = `${root}:not([${progressOptions.attribute("shape")}="ring"]):has(${bar}:not([value]))::after`;
const indeterminateRing = `${ring}:has(${bar}:not([value]))::before`;

export const progressStyles = css`
  ${root} {
    --progress-ink: ${uiTokens.accent.base};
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
    -webkit-appearance: none;
    appearance: none;
    accent-color: var(--progress-ink);
    vertical-align: middle;
  }
  ${native}::-webkit-progress-bar {
    background: ${uiTokens.surface.fill};
    border-radius: inherit;
  }
  ${native}::-webkit-progress-value {
    background: var(--progress-ink);
    border-radius: inherit;
  }
  ${native}::-moz-progress-bar {
    background: var(--progress-ink);
    border-radius: inherit;
  }
  ${native}:not([value]) {
    opacity: 0;
  }
  ${indeterminateBar} {
    content: "";
    position: absolute;
    inset-block: 0;
    inset-inline-start: 0;
    width: 36%;
    border-radius: inherit;
    background: var(--progress-ink);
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
  @keyframes ui-progress-ring-turn {
    to {
      transform: rotate(360deg);
    }
  }
  /* Tones: an amount near or past its limit takes the status ink instead of the accent. */
  ${root}[${progressOptions.attribute("tone")}="warning"] {
    --progress-ink: ${uiTokens.status.warning};
  }
  ${root}[${progressOptions.attribute("tone")}="danger"] {
    --progress-ink: ${uiTokens.status.danger};
  }
  ${progressPartRefs.center} {
    display: none;
  }
  /* Ring: the share fills clockwise from the top; the native element stays for assistive
     technology and the middle shows the host's value. */
  ${ring} {
    display: grid;
    flex-shrink: 0;
    place-items: center;
    width: 56px;
    height: 56px;
    border-radius: 50%;
    corner-shape: round;
    background: transparent;
  }
  ${ring}::before {
    content: "";
    position: absolute;
    inset: 0;
    border-radius: 50%;
    corner-shape: round;
    background: conic-gradient(
      var(--progress-ink) calc(var(--progress-share) * 360deg),
      ${uiTokens.surface.fill} 0
    );
    -webkit-mask: radial-gradient(
      farthest-side,
      transparent calc(100% - 6.5px),
      black calc(100% - 6px)
    );
    mask: radial-gradient(
      farthest-side,
      transparent calc(100% - 6.5px),
      black calc(100% - 6px)
    );
  }
  ${indeterminateRing} {
    background: conic-gradient(var(--progress-ink) 90deg, ${uiTokens.surface.fill} 0);
    animation: ui-progress-ring-turn ${uiTokens.motion.loop} linear infinite;
  }
  ${ring} ${progressPartRefs.center} {
    position: relative;
    display: block;
    max-width: calc(100% - 16px);
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    text-align: center;
    color: ${uiTokens.ink.primary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
    font-weight: ${uiTokens.type.weight.semibold};
    font-variant-numeric: tabular-nums;
  }
  ${ring} ${bar} {
    position: absolute;
    width: 1px;
    height: 1px;
    padding: 0;
    margin: -1px;
    overflow: hidden;
    clip-path: inset(50%);
    white-space: nowrap;
    opacity: 0;
    pointer-events: none;
  }
  @media (prefers-reduced-motion: reduce) {
    ${indeterminateBar} {
      animation: none;
      inset-inline-start: 32%;
    }
    ${indeterminateRing} {
      animation: none;
    }
  }
`;
