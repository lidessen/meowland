import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Shimmer } from "../../components/shimmer";
const shimmerPartRefs = parts<typeof Shimmer>("shimmer");
export const shimmerStyles = css`
  ${shimmerPartRefs.root} {
    position: relative;
    display: inline-block;
    max-width: 100%;
    min-width: 0;
    vertical-align: top;
  }
  ${shimmerPartRefs.content} {
    color: inherit;
  }
  ${shimmerPartRefs.decoration} {
    display: none;
    position: absolute;
    inset: 0;
    overflow: hidden;
    pointer-events: none;
    user-select: none;
    color: ${uiTokens.ink.primary};
    /* A band of full ink about 112px wide crosses text that rests in muted ink. */
    mask-image: linear-gradient(
      90deg,
      transparent calc(50% - 56px),
      black 50%,
      transparent calc(50% + 56px)
    );
    mask-size: calc(200% + 224px) 100%;
    mask-repeat: no-repeat;
  }
  ${shimmerPartRefs.decoration} * {
    color: inherit !important;
  }
  ${shimmerPartRefs.decoration} [data-shimmer-decoration] {
    background: currentColor;
  }
  ${shimmerPartRefs.root}[data-pending] > ${shimmerPartRefs.content} {
    color: color-mix(in srgb, currentColor 55%, transparent);
  }
  ${shimmerPartRefs.root}[data-pending] > ${shimmerPartRefs.decoration} {
    display: block;
    animation: ui-shimmer ${uiTokens.motion.sweep} linear infinite;
  }
  @keyframes ui-shimmer {
    from {
      mask-position: 100% 0;
    }
    to {
      mask-position: 0 0;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${shimmerPartRefs.root}[data-pending] > ${shimmerPartRefs.decoration} {
      display: none;
      animation: none;
    }
    ${shimmerPartRefs.root}[data-pending] > ${shimmerPartRefs.content} {
      color: inherit;
    }
  }
`;
