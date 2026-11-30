import { css } from "meowcss/meowjsx";
import { uiTokens } from "meowtail/theme";

/** Layout owned by the documentation site's block catalog. */
export const blockStyles = css`
  .docs-block-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(min(100%, 240px), 1fr));
    gap: ${uiTokens.space.section};
  }
  .docs-block-card {
    min-width: 0;
    padding: ${uiTokens.space.panel};
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.card};
    background: ${uiTokens.surface.raised};
  }
  .docs-block-card-title {
    margin: 0 0 ${uiTokens.space.group};
    font-size: ${uiTokens.type.body};
  }
  .docs-block-card-description {
    margin: 0;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
  }
  .docs-block-preview {
    overflow: hidden;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.card};
    background: ${uiTokens.surface.canvas};
  }
  .docs-block-preview-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: ${uiTokens.space.group};
    padding: ${uiTokens.space.group};
    border-bottom: ${uiTokens.line.width} solid ${uiTokens.line.divider};
  }
  .docs-block-preview-modes {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: ${uiTokens.space.group};
  }
  .docs-block-preview-choice[data-active] {
    background: ${uiTokens.surface.fill};
    border-radius: ${uiTokens.radius.controlSmall};
  }
  .docs-block-preview-window {
    overflow: auto;
    min-width: 0;
    background: ${uiTokens.surface.canvas};
  }
  .docs-block-preview-frame {
    display: block;
    width: 100%;
    height: 680px;
    border: 0;
  }
  .docs-block-preview[data-preview-mode="phone"] .docs-block-preview-frame {
    width: min(100%, 390px);
    margin-inline: auto;
  }
  .docs-block-preview[data-preview-mode="embedded"] .docs-block-preview-frame {
    min-width: 900px;
  }
  .docs-block-dependency {
    min-width: 0;
  }
  .docs-block-dependency-title {
    cursor: pointer;
    padding-block: ${uiTokens.space.group};
  }
`;
