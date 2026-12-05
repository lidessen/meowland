import { css } from "meowcss/meowjsx";
import { uiTokens } from "meowtail/theme";

/** Layout owned by the documentation site's Blocks pages and their viewer. */
export const blockStyles = css`
  .docs-suite-switcher {
    display: flex;
    flex-wrap: wrap;
    gap: ${uiTokens.space.group};
    margin-bottom: ${uiTokens.space.group};
  }
  .docs-suite-switcher button {
    cursor: pointer;
    padding: ${uiTokens.space.group};
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.controlSmall};
    background: ${uiTokens.surface.raised};
    color: inherit;
    font: inherit;
  }
  .docs-suite-switcher button[aria-pressed="true"] {
    background: ${uiTokens.surface.fill};
  }
  .docs-block-categories {
    display: flex;
    flex-wrap: wrap;
    gap: ${uiTokens.space.group};
    margin-block-end: ${uiTokens.space.section};
  }
  .docs-block-category {
    padding: 4px 12px;
    border-radius: ${uiTokens.radius.controlSmall};
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
  }
  .docs-block-category:hover {
    color: ${uiTokens.ink.primary};
  }
  .docs-block-category[aria-current] {
    background: ${uiTokens.surface.fill};
    color: ${uiTokens.ink.primary};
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
  /* The preset widths are a detail of the wide toolbar; a phone keeps the names, and the groups wrap whole. */
  .docs-block-viewports {
    flex: none;
    white-space: nowrap;
  }
  @media (max-width: 720px) {
    .docs-block-width {
      display: none;
    }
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
  [data-docs-tabs=""].docs-block-tabs .docs-block-viewports {
    display: none;
  }
  [data-docs-tabs=""].docs-block-tabs [role="tabpanel"][hidden] {
    display: block !important;
  }
  /* The viewport controls and reload belong to the preview. */
  .docs-block[data-view="code"] .docs-block-viewports,
  .docs-block[data-view="code"] [data-block-action="reload"] {
    display: none;
  }
  .docs-block-stage {
    padding: ${uiTokens.space.group} 20px ${uiTokens.space.group} ${uiTokens.space.group};
    background: ${uiTokens.surface.canvas};
  }
  .docs-block-window {
    position: relative;
    width: 100%;
    max-width: 100%;
  }
  .docs-block-frame {
    display: block;
    width: 100%;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.card};
    background: ${uiTokens.surface.canvas};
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
    .docs-block-files {
      grid-template-columns: minmax(0, 1fr);
    }
  }
`;
