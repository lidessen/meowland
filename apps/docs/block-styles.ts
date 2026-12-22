import { css } from "meowcss/meowjsx";
import { uiTokens } from "meowtail/theme";

/** Layout owned by the documentation site's Blocks pages and their viewer. */
export const blockStyles = css`
  /* Application previews can use the space a reading column leaves at its sides. */
  .docs-content:has(.docs-blocks-page) .docs-article {
    max-width: 1440px;
  }
  .docs-article .docs-blocks-page [data-slot="page-content"] {
    gap: ${uiTokens.space.section};
  }
  .docs-block-suite [data-suite-panel] {
    min-width: 0;
  }
  .docs-block-suite .docs-block-heading {
    display: none;
  }
  .docs-block-suite .docs-block-tools {
    flex: 1;
  }
  .docs-block-suite .docs-block-actions {
    margin-inline-start: auto;
  }
  .docs-block-suite [data-suite-picker] {
    display: none;
  }
  .docs-suite-switcher {
    display: flex;
    flex-wrap: wrap;
    column-gap: ${uiTokens.space.section};
    border-bottom: ${uiTokens.line.width} solid ${uiTokens.line.edge};
  }
  .docs-suite-switcher button {
    cursor: pointer;
    min-height: ${uiTokens.control.regular};
    padding: ${uiTokens.space.group} 0;
    border: 0;
    border-bottom: 2px solid transparent;
    border-radius: 0;
    background: transparent;
    color: ${uiTokens.ink.secondary};
    font: inherit;
  }
  .docs-suite-switcher button[aria-pressed="true"] {
    color: ${uiTokens.ink.primary};
    border-bottom-color: currentColor;
  }
  .docs-suite-switcher button:hover:not([aria-pressed="true"]) {
    color: ${uiTokens.ink.primary};
    border-bottom-color: ${uiTokens.line.controlHover};
  }
  .docs-block-categories {
    display: flex;
    flex-wrap: wrap;
    gap: ${uiTokens.space.group};
  }
  .docs-block-category {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    text-decoration: none;
    padding: 4px 12px;
    border-radius: ${uiTokens.radius.controlSmall};
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
  }
  .docs-block-category:hover {
    background: ${uiTokens.surface.fill};
    border-color: ${uiTokens.line.control};
    color: ${uiTokens.ink.primary};
  }
  .docs-block-category[aria-current] {
    background: ${uiTokens.surface.fill};
    color: ${uiTokens.ink.primary};
    border-color: ${uiTokens.line.control};
    font-weight: ${uiTokens.type.weight.semibold};
  }
  .docs-block-count {
    font-size: ${uiTokens.type.caption};
    color: ${uiTokens.ink.tertiary};
  }
  .docs-suite-list {
    display: grid;
    gap: ${uiTokens.space.section};
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 420px), 1fr));
  }
  .docs-suite-list:empty {
    display: none;
  }
  .docs-suite-banner {
    display: grid;
    grid-template-columns: minmax(0, 1fr) auto;
    align-items: center;
    gap: 20px;
    padding: ${uiTokens.space.section};
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.card};
    background: ${uiTokens.surface.raised};
  }
  .docs-suite-banner h2 {
    font-size: ${uiTokens.type.title};
    font-weight: ${uiTokens.type.weight.semibold};
    margin: 4px 0;
  }
  .docs-suite-banner p {
    margin: 0 0 12px;
    color: ${uiTokens.ink.secondary};
  }
  .docs-suite-eyebrow {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
  }
  .docs-suite-meta {
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
    margin-bottom: ${uiTokens.space.group};
  }
  .docs-suite-pill {
    padding: 4px 10px;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.full};
    font-size: ${uiTokens.type.caption};
  }
  .docs-shell .docs-suite-banner-cta {
    padding: 10px 14px;
    border-radius: ${uiTokens.radius.controlSmall};
    background: ${uiTokens.action.primary};
    color: ${uiTokens.action.onPrimary};
    text-decoration: none;
    text-align: center;
    font-weight: ${uiTokens.type.weight.medium};
  }
  .docs-block-list {
    min-width: 0;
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
  [data-docs-tabs=""].docs-block-tabs .docs-block-tools > [role="tablist"],
  [data-docs-tabs=""].docs-block-tabs .docs-block-theme,
  [data-docs-tabs=""].docs-block-tabs .docs-block-viewports {
    display: none;
  }
  [data-docs-tabs=""].docs-block-tabs [role="tabpanel"][hidden] {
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
  :root[data-docs-navigation-folds] .docs-block-frame:not([data-meowbook-ready]) {
    opacity: 0;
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
    :root[data-docs-navigation-folds] .docs-block-frame {
      transition: none;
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
  /* The themes guide: one block per theme, each in a frame of the block's declared height. */
  .docs-theme-preview {
    min-width: 0;
    overflow: hidden;
    border-radius: ${uiTokens.radius.card};
  }
  .docs-theme-frame {
    height: 560px;
  }
  .docs-theme-scenes {
    margin: 0;
    padding-inline-start: 1.25em;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
    line-height: ${uiTokens.type.line.label};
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
  .docs-block-sources {
    min-width: 0;
  }
  @media (max-width: 720px) {
    .docs-block-suite .docs-suite-switcher {
      display: none;
    }
    .docs-block-suite [data-suite-picker] {
      display: block;
    }
    .docs-block-categories {
      flex-wrap: nowrap;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
      padding-bottom: 4px;
    }
    .docs-block-category {
      flex: none;
      white-space: nowrap;
    }
    .docs-suite-banner {
      grid-template-columns: minmax(0, 1fr);
    }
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
      padding: 8px;
    }
    .docs-block-frame {
      max-height: 70dvh;
    }
  }
`;
