import { css } from "meowcss/meowjsx";
import { uiTokens } from "meowtail/theme";

export const stageStyles = css`
  @keyframes docs-frame-shimmer {
    from {
      background-position: 100% 0;
    }
    to {
      background-position: -100% 0;
    }
  }
  .docs-block {
    min-width: 0;
    scroll-margin-top: ${uiTokens.space.panel};
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.card};
    background: ${uiTokens.surface.raised};
    overflow: hidden;
  }
  .docs-block-tabs {
    display: block;
  }
  .docs-block-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: ${uiTokens.space.group} ${uiTokens.space.section};
    padding: ${uiTokens.space.group} ${uiTokens.space.section};
    border-bottom: ${uiTokens.line.width} solid ${uiTokens.line.divider};
  }
  .docs-block-tools [role="tablist"] {
    display: inline-flex;
    gap: 4px;
  }
  .docs-block-tools [role="tab"] {
    font: inherit;
    color: ${uiTokens.ink.secondary};
    background: transparent;
    border: 0;
    border-radius: ${uiTokens.radius.controlSmall};
    padding: 6px 10px;
    cursor: pointer;
  }
  .docs-block-tools [role="tab"][aria-selected="true"] {
    background: ${uiTokens.surface.fill};
    color: ${uiTokens.ink.primary};
  }
  [data-meowbook-stage] [hidden] {
    display: none;
  }
  .docs-block-heading {
    flex: 1 1 220px;
    min-width: 0;
  }
  .docs-block-title {
    margin: 0;
    font-size: ${uiTokens.type.body};
    font-weight: ${uiTokens.type.weight.semibold};
  }
  .docs-block-description {
    margin: 0;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
    line-height: ${uiTokens.type.line.label};
  }
  .docs-block-tools {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: ${uiTokens.space.group};
    min-width: 0;
  }
  .docs-block-tools .docs-block-viewports,
  .docs-block .docs-block-theme {
    width: auto;
    flex: none;
  }
  .docs-block-actions {
    flex: none;
    display: flex;
    align-items: center;
    gap: 2px;
  }
  [data-block-action="copy"] > svg:last-child,
  [data-block-action="copy"][data-copied] > svg:first-child {
    display: none;
  }
  [data-block-action="copy"][data-copied] > svg:last-child {
    display: block;
    color: ${uiTokens.status.success};
  }
  /* Without the page script both panels stay readable and the controls that need it stay out. */
  [data-stage-tabs=""].docs-block-tabs .docs-block-tools > [role="tablist"],
  [data-stage-tabs=""].docs-block-tabs .docs-block-theme,
  [data-stage-tabs=""].docs-block-tabs .docs-block-viewports {
    display: none;
  }
  [data-stage-tabs=""].docs-block-tabs [role="tabpanel"][hidden] {
    display: block !important;
  }
  /* The viewport controls and reload belong to the preview. */
  .docs-block[data-view="code"] .docs-block-theme,
  .docs-block[data-view="code"] .docs-block-viewports,
  .docs-block[data-view="code"] [data-block-action="reload"] {
    display: none;
  }
  .docs-block-stage {
    padding: ${uiTokens.space.group} 20px ${uiTokens.space.group} ${uiTokens.space.group};
    background: ${uiTokens.surface.fill};
  }
  body[data-docs-block-fullscreen="true"] {
    overflow: hidden;
  }
  .docs-block-fullscreen-bar,
  .docs-block-fullscreen-bar[hidden] {
    display: none;
  }
  .docs-block[data-fullscreen="true"] .docs-block-stage {
    position: fixed;
    inset: 0;
    z-index: 60;
    display: flex;
    flex-direction: column;
    padding: 0;
    background: ${uiTokens.surface.canvas};
  }
  .docs-block[data-fullscreen="true"] .docs-block-fullscreen-bar:not([hidden]) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
    flex: 0 0 auto;
    min-height: 44px;
    padding: calc(6px + env(safe-area-inset-top, 0px)) max(12px, env(safe-area-inset-right, 0px))
      6px max(12px, env(safe-area-inset-left, 0px));
    border-bottom: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    background: ${uiTokens.surface.raised};
  }
  .docs-block-fullscreen-title {
    margin-inline-end: auto;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    color: ${uiTokens.ink.secondary};
    font: ${uiTokens.type.weight.medium} ${uiTokens.type.label} / ${uiTokens.type.line.label}
      ${uiTokens.type.sans};
  }
  .docs-block[data-fullscreen="true"] .docs-block-window {
    flex: 1 1 auto;
    min-height: 0;
    width: 100% !important;
    height: auto;
    max-width: none;
    border-radius: 0;
  }
  .docs-block[data-fullscreen="true"] .docs-block-surface,
  .docs-block[data-fullscreen="true"] .docs-block-frame {
    height: 100% !important;
    max-height: none;
    border: 0;
    border-radius: 0;
  }
  .docs-block[data-fullscreen="true"] .docs-block-handle {
    display: none;
  }
  .docs-block-fullscreen-exit {
    position: static;
    flex-shrink: 0;
    display: inline-flex;
    align-items: center;
    gap: 6px;
    padding: 6px 12px;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.full};
    background: ${uiTokens.surface.overlay};
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.label} / ${uiTokens.type.line.label} ${uiTokens.type.sans};
    cursor: pointer;
  }
  .docs-block-fullscreen-exit[hidden] {
    display: none;
  }
  .docs-block[data-view="preview"] .docs-block-panel {
    padding-block: 0;
  }
  .docs-block-window {
    margin-inline: auto;
    position: relative;
    width: 100%;
    max-width: 100%;
    border-radius: ${uiTokens.radius.card};
    background: linear-gradient(
      110deg,
      ${uiTokens.surface.fill},
      ${uiTokens.surface.raised},
      ${uiTokens.surface.fill}
    );
    background-size: 200% 100%;
    animation: docs-frame-shimmer ${uiTokens.motion.sweep} linear infinite;
  }
  .docs-block-surface .docs-block-frame {
    border: none;
  }
  .docs-block-surface {
    overflow: clip;
    border-radius: inherit;
  }
  .docs-block-window:has(.docs-block-frame[data-meowbook-ready]) {
    background: none;
    animation: none;
  }
  .docs-block-frame {
    transform-origin: top left;
    display: block;
    width: 100%;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.card};
    background: ${uiTokens.surface.canvas};
  }
  :root[data-docs-navigation-folds] .docs-block-frame {
    transition: opacity ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  .docs-block-source-status {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
    padding: 4px 8px;
  }
  @media (prefers-reduced-motion: reduce) {
    .docs-block-window {
      animation: none;
    }
  }
  .docs-block[data-resizing] .docs-block-frame {
    pointer-events: none;
  }
  .docs-block-handle {
    position: absolute;
    inset-block: 0;
    inset-inline-end: -16px;
    display: flex;
    align-items: center;
    justify-content: center;
    width: 14px;
    cursor: ew-resize;
    touch-action: none;
  }
  .docs-block-handle::before {
    content: "";
    width: 4px;
    height: 48px;
    border-radius: ${uiTokens.radius.full};
    background: ${uiTokens.line.control};
  }
  .docs-block-handle:hover::before,
  .docs-block-handle:focus-visible::before,
  .docs-block[data-resizing] .docs-block-handle::before {
    background: ${uiTokens.accent.base};
  }
  .docs-block-code {
    display: grid;
    gap: ${uiTokens.space.group};
    padding: ${uiTokens.space.group};
    min-width: 0;
  }
  .docs-block-contract p {
    margin: 0;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
    line-height: ${uiTokens.type.line.label};
  }
  .docs-block-contract strong {
    color: ${uiTokens.ink.primary};
    font-weight: ${uiTokens.type.weight.medium};
  }
  .docs-block-files {
    display: grid;
    grid-template-columns: minmax(180px, 240px) minmax(0, 1fr);
    gap: ${uiTokens.space.group};
    align-items: start;
  }
  .stage-file-list {
    list-style: none;
    margin: 0;
    padding: 0;
    min-width: 0;
  }
  .stage-file-list .stage-file-list {
    padding-inline-start: 12px;
  }
  .stage-file-list summary,
  .stage-file-list button {
    cursor: pointer;
    color: ${uiTokens.ink.secondary};
    font: inherit;
    font-size: ${uiTokens.type.label};
    overflow-wrap: anywhere;
    padding: 6px;
    border-radius: ${uiTokens.radius.controlSmall};
  }
  .stage-file-list button {
    display: flex;
    align-items: center;
    gap: 6px;
    text-align: start;
    width: 100%;
    border: 0;
    background: transparent;
  }
  .stage-file-list svg {
    flex: none;
    vertical-align: middle;
  }
  .stage-file-list summary svg {
    margin-inline: 4px;
  }
  .stage-file-list button[data-selected],
  .stage-file-list button:hover {
    background: ${uiTokens.surface.fill};
    color: ${uiTokens.ink.primary};
  }
  .stage-file-list small {
    color: ${uiTokens.ink.tertiary};
    margin-inline-start: auto;
  }
  .docs-block-sources {
    min-width: 0;
  }
  @media (max-width: 720px) {
    .docs-block-files {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  @media (max-width: 640px) {
    .docs-block-fullscreen-title,
    .docs-block-handle {
      display: none;
    }
    .docs-block-bar {
      padding: 12px;
      gap: 10px;
    }
    .docs-block-stage {
      padding: 0;
    }
    .docs-block-window {
      border-radius: 0;
    }
    .docs-block-frame {
      max-height: 70dvh;
      border-radius: 0;
    }
  }
`;
