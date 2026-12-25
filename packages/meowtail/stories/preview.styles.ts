import { css, parts } from "meowcss/meowjsx";
import type { Field } from "../src/components/field";
import { uiTokens, logoTokens } from "meowtail/theme";

const fieldPartRefs = parts<typeof Field>("field");

export const previewStyles = css`
  /* Fixture layout only; the components use the production Meowtail theme. */
  html,
  body {
    margin: 0;
    min-width: 0;
    color: ${uiTokens.ink.primary};
    font-family: ${uiTokens.type.sans};
  }
  /* The document paints the canvas and its wash, so the ground fills the viewport while the body
     keeps its content height: an embedding page measures the body to fit its preview frame. */
  html {
    background: ${uiTokens.canvas.wash} ${uiTokens.surface.canvas};
    background-attachment: fixed;
  }
  body {
    background: transparent;
  }
  * {
    box-sizing: border-box;
  }
  .meowui-story {
    /* The height a story that fills its viewport may take: the window less the theme toolbar
       and this padding. An embedded canvas has no toolbar, so only the padding comes off. */
    --workshop-story-inset: ${uiTokens.space.panel};
    --workshop-story-height: calc(100dvh - 90px);
    padding: var(--workshop-story-inset);
    font-size: ${uiTokens.type.body};
    line-height: ${uiTokens.type.leading};
  }
  [data-meowbook-embedded] .meowui-story {
    --workshop-story-height: calc(100dvh - 2 * var(--workshop-story-inset));
  }
  /* A full-screen view fills the window: no inset around the story. */
  [data-meowbook-view] .meowui-story {
    --workshop-story-inset: 0px;
    padding: 0;
  }
  /* The frame a block story draws in; a full-screen view shows the block alone. */
  [data-block-frame] {
    height: var(--workshop-story-height);
    min-height: 0;
    overflow: auto;
    padding: 8px;
    background: ${uiTokens.surface.canvas};
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.card};
  }
  [data-meowbook-view] [data-block-frame] {
    padding: 0;
    border: 0;
    border-radius: 0;
  }
  /* A slim strip above the specimen, ruled by the same divider as the gallery. */
  .workshop-theme-controls {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: ${uiTokens.space.section};
    padding: 10px ${uiTokens.space.panel};
    border-bottom: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.caption};
  }
  .workshop-theme-controls label {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .workshop-theme-controls select {
    max-width: 180px;
    width: auto;
    min-height: ${uiTokens.control.small};
    border-radius: ${uiTokens.radius.md};
    font-size: ${uiTokens.type.label};
  }
  .workshop-composition {
    max-width: 720px;
    margin-inline: auto;
    display: grid;
    gap: ${uiTokens.space.panel};
  }
  .workshop-composition h1 {
    margin: 0;
    font-size: ${uiTokens.type.heading};
    font-weight: ${uiTokens.type.weight.semibold};
    letter-spacing: -0.025em;
  }
  .workshop-composition p {
    margin: 0;
  }
  .workshop-composition-header {
    display: grid;
    gap: 8px;
  }
  .workshop-composition-header p {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.body};
    line-height: ${uiTokens.type.leading};
  }
  .workshop-composition-columns {
    display: grid;
    grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
    gap: ${uiTokens.space.panel};
  }
  .workshop-section {
    display: grid;
    gap: ${uiTokens.space.panel};
    min-width: 0;
  }
  .workshop-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .workshop-navigation {
    display: grid;
    gap: 4px;
    align-content: start;
  }
  @media (max-width: 560px) {
    .workshop-composition-columns {
      grid-template-columns: minmax(0, 1fr);
    }
    .workshop-theme-controls {
      padding-inline: 16px;
    }
  }
  .workshop-stack {
    display: grid;
    gap: ${uiTokens.space.section};
    min-width: 0;
    justify-items: start;
  }
  .workshop-stack > section,
  .workshop-stack > ${fieldPartRefs.root} {
    width: 100%;
  }
  .workshop-stack p,
  .workshop-document p {
    margin: 0;
  }
  .workshop-composition-header h2 {
    margin: 0;
    font-size: ${uiTokens.type.title};
    letter-spacing: -0.01em;
    font-weight: ${uiTokens.type.weight.semibold};
  }
  /* Specimen labels share the small-caps label role the docs and gallery use. */
  .workshop-section-title {
    margin: 0;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.micro};
    font-weight: ${uiTokens.type.weight.medium};
    letter-spacing: 0.04em;
    text-transform: uppercase;
  }
  .workshop-feedback {
    min-height: 20px;
    margin: 0;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
  }
  .workshop-disclosure-detail {
    display: grid;
    gap: 8px;
    min-width: 0;
  }
  .workshop-disclosure-path {
    display: block;
    font-family: ${uiTokens.type.mono};
    font-size: ${uiTokens.type.caption};
    color: ${uiTokens.ink.secondary};
    overflow-wrap: anywhere;
  }
  .workshop-document {
    display: grid;
    gap: 12px;
    line-height: ${uiTokens.type.line.reading};
  }
  .workshop-document h3 {
    margin: 0;
    font-size: ${uiTokens.type.body};
  }
  ${fieldPartRefs.root} + .workshop-document {
    margin-top: 12px;
  }
  .workshop-row {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    align-items: center;
  }
  .workshop-constrained {
    width: min(100%, 560px);
  }
  .workshop-note {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
  }
  .workshop-brand-mark {
    width: 28px;
    height: 28px;

    ${logoTokens.ink.name}: ${uiTokens.ink.primary};
  }
  .workshop-icon-grid {
    display: grid;
    width: 100%;
    grid-template-columns: repeat(auto-fill, minmax(96px, 1fr));
    gap: 8px;
  }
  .workshop-icon-item {
    display: grid;
    justify-items: center;
    gap: 8px;
    padding: 12px 6px;
    border: 1px solid transparent;
    border-radius: ${uiTokens.radius.lg};
    font-size: ${uiTokens.type.micro};
    color: ${uiTokens.ink.secondary};
  }
  .workshop-icon-item[hidden] {
    display: none;
  }
  .workshop-icon-item[aria-pressed="true"] {
    background: ${uiTokens.action.soft};
    border-color: ${uiTokens.state.focus};
    color: ${uiTokens.ink.primary};
  }
  .workshop-icon-scale > .workshop-note {
    min-width: 36px;
  }
  .workshop-brand-grid {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(120px, 1fr));
    gap: 24px;
  }
  .workshop-brand-grid figure {
    margin: 0;
    display: grid;
    gap: 12px;
    justify-items: center;
    align-content: center;
    grid-template-rows: 88px auto;
    align-items: center;
    font-size: ${uiTokens.type.caption};
    color: ${uiTokens.ink.secondary};
  }
  .workshop-brand-grid svg {
    width: 64px;
    height: 64px;
  }
  .workshop-brand-grid .meow-github-icon {
    width: 52px;
    height: 52px;
  }
  @media (max-width: 480px) {
    .meowui-story {
      --workshop-story-inset: 16px;
    }
  }

  /* Fixture composition: preserve relationships without changing component themes. */
  /* A variant matrix, not an action row. Break the grid before short labels have to wrap;
     if a phone is too narrow for two cells, show whole actions on separate rows. */
  .workshop-foundation-action-grid {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 11.5rem), 1fr));
    gap: 8px;
    align-items: center;
    justify-items: start;
    width: 100%;
  }
  .workshop-foundation-range {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 12px;
    width: 100%;
  }
  .workshop-foundation-range > label {
    display: grid;
    min-width: 0;
    gap: 6px;
  }
  /* A field's helper action reads as a follow-on hint under the control, from its start edge. */
  .workshop-foundation-field-action {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 2px;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.caption};
  }
  .workshop-foundation-destructive {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-wrap: wrap;
    width: 100%;
    gap: 12px 24px;
    margin-top: 12px;
  }
  .workshop-search-results {
    display: grid;
    width: 100%;
    border-block: ${uiTokens.line.width} solid ${uiTokens.line.divider};
  }
  .workshop-icon-state-sample {
    display: grid;
    justify-items: center;
    min-width: 56px;
    gap: 4px;
  }
  .workshop-search-results article {
    padding-block: 12px;
  }
  .workshop-search-results article:not([hidden]) ~ article:not([hidden]) {
    border-top: ${uiTokens.line.width} solid ${uiTokens.line.divider};
  }
  .workshop-search-results h3 {
    margin: 0 0 3px;
    font-size: ${uiTokens.type.body};
    font-weight: ${uiTokens.type.weight.medium};
  }
  .workshop-search-results p {
    margin: 0;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
  }
  .workshop-search-results [data-search-empty] {
    padding-block: 20px;
  }
  .workshop-foundation-empty-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 32px;
    width: 100%;
  }
  .workshop-foundation-empty-sample {
    min-width: 0;
  }
  .workshop-foundation-empty-sample > .workshop-section-title {
    margin: 0;
  }
  .workshop-foundation-empty-sample > .workshop-feedback {
    text-align: center;
  }
  @media (max-width: 600px) {
    .workshop-foundation-empty-grid {
      grid-template-columns: minmax(0, 1fr);
    }
  }
  /* Outer host layout for composite filter bars; controls keep their theme styles. */
  .workshop-filter-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-width: 0;
  }
  .workshop-filter-field {
    flex: 1 1 180px;
    min-width: 0;
  }
`;
