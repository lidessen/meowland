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
  /* The themes guide: one block per theme, each in a frame of the block's declared height. */
  .docs-theme-scenes {
    margin: 0;
    padding-inline-start: 1.25em;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
    line-height: ${uiTokens.type.line.label};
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
  }
`;
