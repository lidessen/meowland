import { compileTokens, defineTokens, type TokenSet } from "meowcss";
import { css, parts } from "meowcss/meowjsx";
import { blockStyles } from "./block-styles";
import type {
  Breadcrumb,
  CodeBlock,
  SidebarContent,
  Page,
  PageHeader,
  Prose,
  SearchInput,
  Section,
  Table,
  Tabs,
} from "meowtail";
import {
  defineMeowtailTheme,
  doodleUiTokens,
  journalUiTokens,
  meowUiTokens,
  ottrUiTokens,
  pineUiTokens,
  standardOptions,
  uiTokens,
} from "meowtail/theme";

const breadcrumb = parts<typeof Breadcrumb>("breadcrumb");
const codeBlock = parts<typeof CodeBlock>("code-block");
const sidebarContent = parts<typeof SidebarContent>("sidebar-content");
const page = parts<typeof Page>("page");
const pageHeader = parts<typeof PageHeader>("page-header");
const prose = parts<typeof Prose>("prose");
const searchInput = parts<typeof SearchInput>("search-input");
const section = parts<typeof Section>("section");
const table = parts<typeof Table>("table");
const tabs = parts<typeof Tabs>("tabs");

/** Measurements owned by the documentation layout. */
export const docsTokens = defineTokens("docs", {
  sidebarWidth: "256px",
  headerHeight: "56px",
  readingWidth: "720px",
  homeWidth: "960px",
  previewHeight: "440px",
  previewHeightTall: "680px",
  codeHeight: "480px",
  navigationProgress: "1.2s",
});

/** The root attribute that selects the reader's site theme; standard when absent. */
export const DOCS_THEME_ATTRIBUTE = "data-docs-theme";

/** Where the reader's choices persist; the playground reads the same keys. */
export const DOCS_APPEARANCE_STORE = "meowland-docs-appearance";
export const DOCS_THEME_STORE = "meowland-docs-theme";

/** The site themes a reader can choose besides standard, as the gallery's `theme` parameter names them. */
export const DOCS_THEMES = ["journal", "meow", "ottr", "doodle", "pine"] as const;
export type DocsTheme = "standard" | (typeof DOCS_THEMES)[number];

export const DOCS_THEME_LABELS = {
  standard: "Standard",
  journal: "Journal",
  meow: "Meow",
  ottr: "Ottr",
  doodle: "Doodle",
  pine: "Pine",
} as const satisfies Record<DocsTheme, string>;

/**
 * One theme's values of the same `--ui-*` roles, in force under `data-docs-theme="<name>"`. The
 * site keeps one stylesheet and one theme root, so switching themes is one attribute and needs no
 * reload. These rules have the same zero specificity as the standard ones and follow them, so they
 * win for every scheme.
 */
function scopedThemeTokens(name: (typeof DOCS_THEMES)[number], tokens: TokenSet) {
  const scope = `[${DOCS_THEME_ATTRIBUTE}="${name}"]`;
  return css`
    ${compileTokens(tokens, {
      constants: `:where(${scope}[data-meowcss-theme], ${scope} [data-meowcss-theme]):where(:scope,*)`,
      sources: [
        {
          options: "scheme",
          selector: `:where(${scope}[data-meowcss-scope], ${scope} [data-meowcss-scope]):where(:scope,*)`,
        },
        {
          options: standardOptions,
          selector: `:where(${scope}[data-meowcss-scope], ${scope} [data-meowcss-scope]):where(:scope,*)`,
        },
      ],
    })}
  `;
}

export const docsJournalTokenStyles = scopedThemeTokens("journal", journalUiTokens);
export const docsMeowTokenStyles = scopedThemeTokens("meow", meowUiTokens);
export const docsOttrTokenStyles = scopedThemeTokens("ottr", ottrUiTokens);
export const docsDoodleTokenStyles = scopedThemeTokens("doodle", doodleUiTokens);
export const docsPineTokenStyles = scopedThemeTokens("pine", pineUiTokens);

/** A reading environment built from the shared palette and component metadata. */
export const docsStyles = css`
  :root[data-docs-navigating]::before {
    content: "";
    position: fixed;
    top: 0;
    left: 0;
    right: 0;
    height: 2px;
    z-index: 40;
    pointer-events: none;
    background: ${uiTokens.accent.base};
    transform-origin: left;
    animation: docs-nav-progress ${docsTokens.navigationProgress} ease-out infinite;
  }
  @keyframes docs-nav-progress {
    from {
      transform: scaleX(0);
    }
    to {
      transform: scaleX(1);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    :root[data-docs-navigating]::before {
      animation: none;
    }
  }

  html,
  body {
    margin: 0;
    padding: 0;
  }
  html {
    scroll-padding-top: 88px;
  }
  body {
    background: ${uiTokens.canvas.wash} ${uiTokens.surface.canvas};
    background-attachment: fixed;
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.line.reading} ${uiTokens.type.sans};
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
  }
  * {
    box-sizing: border-box;
  }
  /*
   * Link rule. A link in running text (Prose, a note, a section description) reads as a link:
   * accent ink and an underline, the look of the Link part. A link that only moves around the
   * site (the table of contents, a card title on an index page, "Open in playground", "Open full
   * screen", the pager) is quiet: the surrounding ink and no underline at rest, an underline on
   * hover, and a heavier weight while it marks the current page. Plain site links take the
   * surrounding ink. Library parts (Link, a Button or Item rendered as a link) and Prose links
   * keep the look the theme gives them; the theme's rules carry no specificity, so this reset
   * must not reach them.
   */
  .docs-shell a:not(:where([data-slot], ${prose.root} a)) {
    color: inherit;
    text-decoration: none;
  }
  .docs-note a:not([data-slot]),
  .docs-sections p a:not([data-slot]) {
    color: ${uiTokens.accent.ink};
    text-decoration: underline;
    text-decoration-thickness: 1px;
    text-underline-offset: 3px;
  }
  .docs-note a:not([data-slot]):hover,
  .docs-sections p a:not([data-slot]):hover {
    color: ${uiTokens.ink.primary};
  }
  .docs-quiet-link[data-slot] {
    color: inherit;
    text-decoration: none;
  }
  .docs-quiet-link[data-slot]:hover,
  .docs-quiet-link[data-slot]:focus-visible {
    color: ${uiTokens.ink.primary};
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .docs-quiet-link[data-slot]:is([aria-current], [data-current]) {
    color: ${uiTokens.ink.primary};
    font-weight: ${uiTokens.type.weight.semibold};
  }
  :focus-visible {
    outline: 2px solid ${uiTokens.state.focus};
    outline-offset: 3px;
  }
  [hidden] {
    display: none !important;
  }
  .docs-shell {
    display: grid;
    grid-template-columns: ${docsTokens.sidebarWidth} minmax(0, 1fr);
    align-items: start;
    min-height: 100vh;
  }

  /* The catalog is compact and visually separate from the reading surface. */
  .docs-mobile-bar {
    display: none;
  }
  .docs-sidebar {
    position: sticky;
    top: 0;
    display: flex;
    flex-direction: column;
    height: 100vh;
    min-height: 0;
    padding: 0 12px;
    background: ${uiTokens.surface.canvas};
    border-right: ${uiTokens.line.width} solid ${uiTokens.line.edge};
  }
  .docs-brand {
    display: flex;
    align-items: center;
    gap: 9px;
    height: 76px;
    flex-shrink: 0;
    padding: 0 10px;
    color: ${uiTokens.ink.primary};
    font-size: ${uiTokens.type.title};
    font-weight: ${uiTokens.type.weight.semibold};
    letter-spacing: -0.02em;
  }
  .docs-brand > img {
    width: 28px;
    height: 28px;
    object-fit: contain;
  }
  .docs-logo-dark {
    display: none;
  }
  :root[data-meowcss-color-scheme="dark"] .docs-logo-light {
    display: none;
  }
  :root[data-meowcss-color-scheme="dark"] .docs-logo-dark {
    display: block;
  }
  @media (prefers-color-scheme: dark) {
    :root[data-meowcss-color-scheme="auto"] .docs-logo-light {
      display: none;
    }
    :root[data-meowcss-color-scheme="auto"] .docs-logo-dark {
      display: block;
    }
  }
  .docs-brand > span {
    margin-left: auto;
    color: ${uiTokens.ink.tertiary};
    font: ${uiTokens.type.micro} / ${uiTokens.type.line.micro} ${uiTokens.type.mono};
    letter-spacing: 0;
  }
  .docs-search {
    flex: none;
    margin-bottom: 4px;
  }
  /* The sidebar search is the library SearchInput as-is: same surface, states and ring. */
  .docs-search ${searchInput.control} {
    font-size: ${uiTokens.type.label};
  }
  /* The field's own frame shows focus; the page-wide ring would draw a second box inside it. */
  .docs-search ${searchInput.control}:focus-visible {
    outline: none;
  }
  .docs-catalog {
    flex: 1;
    overflow-y: auto;
    min-height: 0;
    padding: 16px 0 24px;
    scrollbar-width: thin;
    scrollbar-color: ${uiTokens.line.edge} transparent;
  }
  /* SidebarContent keeps its own rows, group titles, radius and selection; the
     sidebar only sets density. */
  .docs-catalog ${sidebarContent.root} {
    gap: 4px;
    font-size: ${uiTokens.type.label};
  }
  /* Entry pages and packages keep their own breathing room; folded groups sit close together. */
  .docs-catalog ${sidebarContent.group}:not(:has(.docs-nav-toggle)) {
    margin-bottom: 16px;
  }
  .docs-catalog ${sidebarContent.group}:has(.docs-nav-toggle) ${sidebarContent.menu} {
    margin-bottom: 12px;
  }
  .docs-catalog ${sidebarContent.group} {
    gap: 2px;
  }
  .docs-catalog ${sidebarContent.groupLabel} {
    padding-block: 0 6px;
  }
  .docs-catalog ${sidebarContent.menuButton} {
    min-height: 32px;
    color: ${uiTokens.ink.secondary};
  }
  .docs-catalog ${sidebarContent.menuButton}[aria-current="page"] {
    color: ${uiTokens.ink.primary};
  }
  /* Entry pages and packages lead with their icon; it takes the accent where the reader is. */
  .docs-catalog ${sidebarContent.menuIcon} {
    color: ${uiTokens.ink.tertiary};
    transition: color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  .docs-catalog ${sidebarContent.menuButton}:hover ${sidebarContent.menuIcon} {
    color: ${uiTokens.ink.secondary};
  }
  .docs-catalog ${sidebarContent.menuButton}[aria-current="page"] ${sidebarContent.menuIcon} {
    color: ${uiTokens.accent.ink};
  }
  /* A component group names itself with an icon and hangs its rows on a guide line. */
  /* A component group title is a disclosure button that keeps the small-caps label role. */
  .docs-catalog ${sidebarContent.groupLabel}:has(.docs-nav-toggle) {
    padding: 0;
  }
  /* A folding title keeps the SidebarContent navigation-heading role; the button only adds the disclosure. */
  .docs-nav-toggle {
    display: flex;
    align-items: center;
    gap: 8px;
    width: 100%;
    min-height: 28px;
    margin: 0;
    padding: 0 ${uiTokens.space.group};
    border: 0;
    border-radius: ${uiTokens.radius.md};
    background: transparent;
    color: inherit;
    font: inherit;
    letter-spacing: inherit;
    text-align: left;
    text-transform: inherit;
    white-space: nowrap;
    cursor: pointer;
  }
  @media (hover: hover) {
    .docs-nav-toggle:hover {
      background: ${uiTokens.state.hover};
    }
  }
  .docs-nav-toggle > span {
    flex: 1;
    min-width: 0;
    overflow: hidden;
    text-overflow: ellipsis;
  }
  .docs-nav-chevron {
    display: none;
    flex: none;
    transition: transform ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  /* Groups fold only when the script that unfolds them runs; while filtering, every match shows. */
  :root[data-docs-navigation-folds] .docs-nav-chevron {
    display: block;
  }
  :root[data-docs-navigation-folds] .docs-nav-toggle[aria-expanded="false"] .docs-nav-chevron {
    transform: rotate(-90deg);
  }
  :root[data-docs-navigation-folds]
  .docs-catalog:not([data-docs-filtering])
  ${sidebarContent.group}:has(.docs-nav-toggle[aria-expanded="false"])
  ${sidebarContent.menu} {
    display: none;
  }
  .docs-nav-group-icon {
    flex: none;
    color: ${uiTokens.ink.secondary};
  }
  .docs-catalog ${sidebarContent.group}:has(.docs-nav-group-icon) ${sidebarContent.menu} {
    margin-left: 14px;
    padding-left: 6px;
    border-left: ${uiTokens.line.width} solid ${uiTokens.line.divider};
  }
  .docs-catalog ${sidebarContent.group}:has(.docs-nav-group-icon) ${sidebarContent.menuButton}[aria-current="page"] {
    position: relative;
  }
  .docs-catalog
  ${sidebarContent.group}:has(.docs-nav-group-icon)
  ${sidebarContent.menuButton}[aria-current="page"]::before {
    content: "";
    position: absolute;
    top: 7px;
    bottom: 7px;
    left: -7px;
    width: 2px;
    border-radius: ${uiTokens.radius.full};
    background: ${uiTokens.accent.base};
  }
  .docs-catalog-empty {
    margin: 12px 10px;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
    overflow-wrap: anywhere;
  }

  .docs-main {
    display: flex;
    flex-direction: column;
    min-width: 0;
  }
  .docs-header {
    position: sticky;
    top: 0;
    z-index: 2;
    display: flex;
    align-items: center;
    gap: 12px;
    height: ${docsTokens.headerHeight};
    padding: 0 40px;
    background: ${uiTokens.surface.canvas};
    border-bottom: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    min-width: 0;
  }
  /* Search: a field-shaped trigger in the header and a dialog over the site index. */
  .docs-search-open {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    flex: none;
    height: 32px;
    margin-left: auto;
    padding: 0 6px 0 10px;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.md};
    background: ${uiTokens.surface.raised};
    color: ${uiTokens.ink.tertiary};
    font: inherit;
    font-size: ${uiTokens.type.label};
    cursor: pointer;
  }
  .docs-search-open[hidden] {
    display: none;
  }
  .docs-search-open > span {
    min-width: 120px;
    text-align: left;
  }
  .docs-search-open:hover {
    border-color: ${uiTokens.line.control};
    color: ${uiTokens.ink.secondary};
  }
  :is(.docs-search-open, .docs-search-field) kbd {
    padding: 1px 6px;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.sm};
    color: ${uiTokens.ink.tertiary};
    font: ${uiTokens.type.micro} / ${uiTokens.type.line.micro} ${uiTokens.type.mono};
  }
  .docs-search-dialog {
    width: min(600px, calc(100vw - 32px));
    max-height: min(560px, calc(100dvh - 120px));
    margin: 12vh auto auto;
    padding: 0;
    overflow: hidden;
    border: 0;
    border-radius: ${uiTokens.radius.xl};
    background: ${uiTokens.surface.overlay};
    color: ${uiTokens.ink.primary};
    box-shadow: ${uiTokens.shadow.float};
  }
  .docs-search-dialog[open] {
    display: flex;
    flex-direction: column;
    animation: docs-search-enter ${uiTokens.motion.settle} ${uiTokens.motion.enter};
  }
  .docs-search-dialog::backdrop {
    background: ${uiTokens.surface.scrim};
  }
  @keyframes docs-search-enter {
    from {
      opacity: 0;
      transform: translateY(-6px) scale(0.98);
    }
  }
  @media (prefers-reduced-motion: reduce) {
    .docs-search-dialog[open] {
      animation: none;
    }
  }
  .docs-search-field {
    display: flex;
    align-items: center;
    gap: 10px;
    padding: 0 16px;
    border-bottom: ${uiTokens.line.width} solid ${uiTokens.line.divider};
    color: ${uiTokens.ink.tertiary};
  }
  .docs-search-field input {
    flex: 1;
    min-width: 0;
    height: 52px;
    border: 0;
    outline: 0;
    background: transparent;
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} ${uiTokens.type.sans};
  }
  .docs-search-field input::-webkit-search-cancel-button {
    display: none;
  }
  .docs-search-results {
    flex: 1;
    min-height: 0;
    margin: 0;
    padding: 6px;
    overflow-y: auto;
    list-style: none;
  }
  .docs-search-results:empty {
    display: none;
  }
  .docs-search-results a {
    display: grid;
    gap: 2px;
    padding: 10px 12px;
    border-radius: ${uiTokens.radius.lg};
    color: inherit;
    text-decoration: none;
  }
  .docs-search-results a[aria-selected="true"] {
    background: ${uiTokens.accent.selected};
  }
  .docs-search-title {
    font-weight: ${uiTokens.type.weight.medium};
  }
  .docs-search-meta {
    overflow: hidden;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.caption};
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .docs-search-empty {
    margin: 0;
    padding: 28px 16px;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.label};
    text-align: center;
  }
  /* On the narrowest screens the header keeps the trail readable: Playground becomes its icon. */
  @media (max-width: 480px) {
    .docs-header-link > span {
      display: none;
    }
    .docs-header-link {
      padding: 0 8px;
    }
  }
  @media (max-width: 900px) {
    .docs-search-open > span,
    .docs-search-open > kbd {
      display: none;
    }
    .docs-search-open {
      width: 32px;
      padding: 0;
      justify-content: center;
    }
  }
  /*
   * The appearance menu: one quiet icon button that shows the current scheme and opens a small
   * panel with the two choices that set how the site looks, the theme and the scheme.
   */
  .docs-appearance-menu {
    position: relative;
    flex: none;
  }
  .docs-appearance {
    display: inline-grid;
    place-items: center;
    width: 32px;
    height: 32px;
    padding: 0;
    border: 0;
    border-radius: ${uiTokens.radius.md};
    background: transparent;
    color: ${uiTokens.ink.secondary};
    cursor: pointer;
  }
  .docs-appearance[hidden] {
    display: none;
  }
  .docs-appearance:hover,
  .docs-appearance[aria-expanded="true"] {
    background: ${uiTokens.state.hover};
    color: ${uiTokens.ink.primary};
  }
  .docs-appearance > svg {
    display: none;
  }
  .docs-appearance[data-appearance="auto"] > .docs-appearance-auto,
  .docs-appearance[data-appearance="light"] > .docs-appearance-light,
  .docs-appearance[data-appearance="dark"] > .docs-appearance-dark {
    display: block;
  }
  .docs-appearance-panel {
    position: absolute;
    top: calc(100% + 8px);
    right: 0;
    z-index: 3;
    display: grid;
    gap: 4px;
    width: 208px;
    padding: 6px;
    border-radius: ${uiTokens.radius.xl};
    background: ${uiTokens.surface.overlay};
    color: ${uiTokens.ink.primary};
    box-shadow: ${uiTokens.shadow.float};
  }
  .docs-appearance-panel[hidden] {
    display: none;
  }
  .docs-appearance-panel fieldset {
    display: grid;
    margin: 0;
    padding: 0;
    border: 0;
  }
  /* A background line: a fieldset border would break around its legend. */
  .docs-appearance-panel fieldset + fieldset {
    padding-top: 4px;
    background: linear-gradient(${uiTokens.line.divider}, ${uiTokens.line.divider}) top / 100%
      ${uiTokens.line.width} no-repeat;
  }
  /* Floated, the legend is an ordinary block, so the fieldset starts above it. */
  .docs-appearance-panel legend {
    float: left;
    width: 100%;
    padding: 8px 8px 4px;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.micro};
    font-weight: ${uiTokens.type.weight.medium};
    line-height: ${uiTokens.type.line.micro};
    letter-spacing: ${uiTokens.type.trackingCaps};
    text-transform: uppercase;
  }
  .docs-appearance-panel label {
    position: relative;
    display: flex;
    align-items: center;
    gap: 8px;
    min-height: ${uiTokens.control.small};
    padding: 0 8px;
    border-radius: ${uiTokens.radius.md};
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
    line-height: ${uiTokens.type.line.label};
    cursor: pointer;
  }
  .docs-appearance-panel label:hover {
    background: ${uiTokens.state.hover};
    color: ${uiTokens.ink.primary};
  }
  .docs-appearance-panel label:has(input:focus-visible) {
    outline: 2px solid ${uiTokens.state.focus};
    outline-offset: -2px;
  }
  /* The radio stays in the Tab and arrow-key order; the row shows its state. */
  .docs-appearance-panel input {
    position: absolute;
    inset: 0;
    margin: 0;
    opacity: 0;
    cursor: pointer;
  }
  .docs-appearance-panel label > span {
    flex: 1;
  }
  .docs-appearance-panel label::after {
    content: "";
    width: ${uiTokens.icon.small};
    height: ${uiTokens.icon.small};
    background: currentColor;
    mask: ${uiTokens.glyph.check} center / contain no-repeat;
    visibility: hidden;
  }
  .docs-appearance-panel label:has(input:checked) {
    color: ${uiTokens.ink.primary};
    font-weight: ${uiTokens.type.weight.medium};
  }
  .docs-appearance-panel label:has(input:checked)::after {
    color: ${uiTokens.accent.ink};
    visibility: visible;
  }
  .docs-appearance-menu:has(.docs-appearance:not([hidden])) + .docs-header-link {
    margin-left: 0;
  }
  /* The filter shows its keyboard shortcut at its end. */
  .docs-search-wrap {
    position: relative;
    flex: none;
  }
  .docs-search-key {
    position: absolute;
    top: 50%;
    right: 10px;
    display: grid;
    place-items: center;
    min-width: 20px;
    height: 20px;
    padding: 0 4px;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.sm};
    color: ${uiTokens.ink.tertiary};
    font: ${uiTokens.type.micro} / 1 ${uiTokens.type.mono};
    pointer-events: none;
    transform: translateY(-50%);
  }
  /* The "/" hint shows only on an empty, unfocused field, and only then holds room at the end;
     otherwise the field's own clear button takes the end. */
  .docs-search-wrap:is(:focus-within, :has(${searchInput.control}:not(:placeholder-shown)))
  .docs-search-key {
    display: none;
  }
  .docs-search-wrap:not(:focus-within):has(${searchInput.control}:placeholder-shown)
  ${searchInput.control} {
    padding-right: 36px;
  }
  /* The way to the playground: a quiet labeled link, not an unnamed glyph. */
  .docs-header-link {
    display: inline-flex;
    flex: none;
    align-items: center;
    gap: 4px;
    min-height: 32px;
    margin-left: auto;
    padding: 0 10px;
    border-radius: ${uiTokens.radius.md};
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
    font-weight: ${uiTokens.type.weight.medium};
    text-decoration: none;
  }
  .docs-header-link:hover {
    background: ${uiTokens.surface.fill};
    color: ${uiTokens.ink.primary};
  }
  .docs-header ${breadcrumb.item}:not(:last-child) ${breadcrumb.current} {
    color: ${uiTokens.ink.secondary};
    font-weight: ${uiTokens.type.weight.regular};
  }
  .docs-header ${breadcrumb.current} {
    font-size: ${uiTokens.type.caption};
    font-weight: ${uiTokens.type.weight.medium};
  }

  /* Identity, installation and prose share one reading axis. */
  .docs-content {
    min-width: 0;
    padding: 48px 40px 0;
  }
  .docs-article {
    width: 100%;
    max-width: ${docsTokens.readingWidth};
    min-width: 0;
    margin-inline: auto;
  }
  .docs-article ${page.root}, .docs-article ${section.root} {
    font-size: ${uiTokens.type.body};
    line-height: ${uiTokens.type.line.reading};
  }
  .docs-article ${page.heading} {
    margin-bottom: 32px;
    gap: 12px;
  }
  .docs-article ${page.eyebrow} {
    font-size: ${uiTokens.type.micro};
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .docs-article ${pageHeader.copy} {
    gap: 14px;
  }
  .docs-article ${pageHeader.description} {
    max-width: 62ch;
    font-size: ${uiTokens.type.title};
    line-height: ${uiTokens.type.line.title};
  }
  .docs-article ${page.content}, .docs-sections {
    display: grid;
    gap: 40px;
    min-width: 0;
  }
  .docs-article ${section.root} {
    gap: 16px;
    scroll-margin-top: 88px;
  }
  .docs-article ${section.title} {
    font-size: ${uiTokens.type.heading};
    font-weight: ${uiTokens.type.weight.semibold};
    line-height: ${uiTokens.type.line.heading};
    letter-spacing: -0.02em;
  }
  .docs-article ${section.description} {
    font-size: ${uiTokens.type.body};
    line-height: ${uiTokens.type.line.reading};
  }
  .docs-article ${section.content} {
    gap: 16px;
  }
  .docs-reading-layout {
    display: grid;
    gap: 32px;
    min-width: 0;
  }
  .docs-toc {
    min-width: 0;
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
    color: ${uiTokens.ink.secondary};
  }
  .docs-toc-desktop {
    display: none;
  }
  .docs-toc-disclosure {
    border-block: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    padding-block: 12px;
  }
  .docs-toc-disclosure > summary {
    display: flex;
    align-items: center;
    justify-content: space-between;
    list-style: none;
    color: ${uiTokens.ink.primary};
    cursor: pointer;
    font-weight: ${uiTokens.type.weight.medium};
  }
  .docs-toc-disclosure > summary::-webkit-details-marker {
    display: none;
  }
  .docs-toc-disclosure > summary > svg {
    color: ${uiTokens.ink.tertiary};
    transition: transform ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  .docs-toc-disclosure[open] > summary > svg {
    transform: rotate(180deg);
  }
  .docs-toc nav {
    display: grid;
    gap: 10px;
    padding-top: 16px;
  }
  .docs-toc a {
    display: block;
  }
  .docs-note {
    margin: 0;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
    line-height: ${uiTokens.type.line.label};
  }
  .docs-example {
    min-width: 0;
    gap: 12px;
  }
  .docs-example-head {
    display: grid;
    gap: 4px;
    min-width: 0;
  }
  .docs-example-title {
    margin: 0;
    font-size: ${uiTokens.type.body};
    font-weight: ${uiTokens.type.weight.semibold};
    letter-spacing: -0.005em;
  }
  .docs-index-title {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  @keyframes docs-frame-shimmer {
    from {
      background-position: 100% 0;
    }
    to {
      background-position: -100% 0;
    }
  }
  .docs-preview {
    position: relative;
    background: linear-gradient(
      110deg,
      ${uiTokens.surface.fill},
      ${uiTokens.surface.raised},
      ${uiTokens.surface.fill}
    );
    background-size: 200% 100%;
    animation: docs-frame-shimmer ${uiTokens.motion.sweep} linear infinite;
    /* The embedded canvas supplies its own layout and inset. */
    padding: 0;
    overflow: hidden;
  }
  .docs-preview-frame {
    background: ${uiTokens.surface.canvas};
    display: block;
    width: 100%;
    height: ${docsTokens.previewHeight};
    border: 0;
  }
  :root[data-docs-navigation-folds] .docs-preview-frame {
    transition: opacity ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  :root[data-docs-navigation-folds] .docs-preview-frame:not([data-meowbook-ready]) {
    opacity: 0;
  }
  @media (prefers-reduced-motion: reduce) {
    .docs-preview {
      animation: none;
    }
    :root[data-docs-navigation-folds] .docs-preview-frame {
      transition: none;
    }
  }
  .docs-preview-frame-tall {
    height: ${docsTokens.previewHeightTall};
  }

  /* Props: the name, a required mark and its JSDoc stack in the first column; types wrap. */
  .docs-prop {
    display: grid;
    gap: 4px;
    min-width: 12rem;
  }
  .docs-prop-name {
    display: inline-flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 8px;
  }
  .docs-prop-name > code {
    font-weight: ${uiTokens.type.weight.semibold};
  }
  .docs-prop-required {
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.caption};
  }
  .docs-prop-note {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
    line-height: ${uiTokens.type.line.label};
    white-space: normal;
  }
  .docs-prop-type {
    white-space: normal;
    overflow-wrap: anywhere;
  }
  .docs-prop-shape {
    display: block;
    padding: 8px 12px;
    border-radius: ${uiTokens.radius.md};
    background: ${uiTokens.surface.fill};
    font-size: ${uiTokens.type.label};
  }
  .docs-prop-none {
    color: ${uiTokens.ink.tertiary};
  }
  .docs-example-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: baseline;
    gap: 8px 16px;
  }
  .docs-status {
    margin-inline-start: 10px;
    vertical-align: middle;
  }
  .docs-family-part {
    min-width: 0;
    padding: 8px 12px;
    border: ${uiTokens.line.width} solid ${uiTokens.line.divider};
    border-radius: ${uiTokens.radius.card};
  }
  .docs-family-part > summary {
    cursor: pointer;
    font-size: ${uiTokens.type.label};
    line-height: ${uiTokens.type.line.label};
  }
  .docs-family-part[open] > summary {
    margin-bottom: 10px;
  }
  .docs-example-open {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    margin-inline-start: auto;
  }
  /* Static fallback: both panels are readable until the page binds the tabs. */
  [data-docs-tabs=""] > ${tabs.list} {
    display: none;
  }
  [data-docs-tabs=""] > ${tabs.panel}[hidden] {
    display: block !important;
  }
  /* The code actions need script; they appear once the page wires them. */
  .docs-article ${codeBlock.actions} {
    display: none;
  }
  [data-docs-code-actions] .docs-article ${codeBlock.actions} {
    display: flex;
  }
  .docs-article ${codeBlock.content} {
    max-height: ${docsTokens.codeHeight};
  }
  .docs-install {
    display: flex;
    align-items: center;
    gap: 10px;
    width: 100%;
    padding: 8px 12px;
  }
  .docs-install > svg {
    flex: none;
    color: ${uiTokens.ink.secondary};
  }
  .docs-install > code {
    flex: 1;
    min-width: 0;
    font: ${uiTokens.type.code} / ${uiTokens.type.line.code} ${uiTokens.type.mono};
    overflow-wrap: anywhere;
  }
  .docs-install-copy > svg:last-child,
  .docs-install-copy[data-copied] > svg:first-child {
    display: none;
  }
  .docs-install-copy[data-copied] > svg:last-child {
    display: block;
    color: ${uiTokens.status.success};
  }

  /* A wider introduction leads into an index, rather than another gallery. */
  .docs-content-home .docs-article {
    max-width: ${docsTokens.homeWidth};
  }
  .docs-home-hero {
    display: grid;
    gap: 40px;
    grid-template-columns: minmax(0, 1.65fr) minmax(240px, 1fr);
    align-items: start;
    padding-block: 12px 28px;
  }
  .docs-home-intro {
    min-width: 0;
  }
  .docs-home-eyebrow {
    margin: 0 0 24px;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.micro};
    letter-spacing: 0.12em;
    text-transform: uppercase;
  }
  .docs-home-intro ${pageHeader.title} {
    max-width: 17ch;
    font-size: ${uiTokens.type.hero};
    line-height: ${uiTokens.type.line.hero};
    letter-spacing: -0.04em;
    text-wrap: balance;
  }
  .docs-home-intro ${pageHeader.description} {
    max-width: 46ch;
    margin-top: 8px;
    font-size: ${uiTokens.type.title};
    line-height: ${uiTokens.type.line.title};
  }
  .docs-home-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 16px 24px;
    margin-top: 28px;
    font-size: ${uiTokens.type.label};
  }
  .docs-home-route {
    min-width: 0;
    padding-top: 6px;
  }
  .docs-home-route-label {
    margin: 0 0 12px;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.micro};
    letter-spacing: 0.08em;
    text-transform: uppercase;
  }
  .docs-home-route h2 {
    margin: 0 0 18px;
    font: ${uiTokens.type.weight.semibold} ${uiTokens.type.heading} / ${uiTokens.type.line.heading}
      ${uiTokens.type.sans};
    letter-spacing: -0.025em;
  }
  .docs-home-route ol {
    list-style: none;
    margin: 20px 0 0;
    padding: 0;
  }
  .docs-home-route li + li {
    border-top: ${uiTokens.line.width} solid ${uiTokens.line.divider};
  }
  .docs-home-route li > a {
    display: flex;
    gap: 14px;
    padding-block: 14px;
  }
  .docs-route-step {
    flex: none;
    padding-top: 2px;
    color: ${uiTokens.ink.secondary};
    font: ${uiTokens.type.code} / ${uiTokens.type.line.code} ${uiTokens.type.mono};
  }
  .docs-home-route li > a > span:last-child {
    display: grid;
    gap: 2px;
  }
  .docs-home-route strong {
    font-size: ${uiTokens.type.label};
    font-weight: ${uiTokens.type.weight.medium};
  }
  .docs-home-route strong + span {
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
  }
  .docs-home-route li > a:hover strong,
  .docs-package-link:hover strong {
    text-decoration: underline;
    text-underline-offset: 4px;
  }
  .docs-home-page ${page.content} {
    gap: 48px;
  }
  .docs-package-grid {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    column-gap: 36px;
  }
  .docs-package-link {
    display: grid;
    grid-template-columns: 36px minmax(0, 1fr);
    gap: 16px;
    padding-block: 24px;
    border-top: ${uiTokens.line.width} solid ${uiTokens.line.divider};
    min-width: 0;
  }
  /* Each entry leads with its icon on a soft accent tile, the same icon the sidebar uses. */
  .docs-package-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 36px;
    height: 36px;
    border-radius: ${uiTokens.radius.lg};
    background: ${uiTokens.accent.soft};
    color: ${uiTokens.accent.ink};
    transition:
      background ${uiTokens.motion.response} ${uiTokens.motion.ease},
      color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  .docs-package-link:hover .docs-package-icon {
    background: ${uiTokens.accent.base};
    color: ${uiTokens.surface.knockout};
  }
  .docs-package-link strong {
    font-size: ${uiTokens.type.title};
    font-weight: ${uiTokens.type.weight.semibold};
    letter-spacing: -0.02em;
  }
  .docs-package-link p {
    margin: 8px 0 12px;
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.label};
    line-height: ${uiTokens.type.line.label};
  }
  .docs-package-version {
    color: ${uiTokens.ink.secondary};
    font: ${uiTokens.type.micro} / ${uiTokens.type.line.micro} ${uiTokens.type.mono};
  }
  .docs-grid {
    display: grid;
    gap: 16px;
    grid-template-columns: repeat(auto-fill, minmax(min(260px, 100%), 1fr));
  }
  .docs-card-link:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  /* The component index reads like a table of contents: a name and its one line. */
  .docs-index {
    display: grid;
    gap: 8px;
  }
  .docs-index-list {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(260px, 1fr));
    column-gap: 32px;
    margin: 0;
    padding: 0;
    list-style: none;
  }
  .docs-index-list > li {
    display: grid;
    align-content: start;
    gap: 2px;
    min-width: 0;
    padding: 10px 0;
    border-top: ${uiTokens.line.width} solid ${uiTokens.line.divider};
  }
  .docs-index-list a {
    color: ${uiTokens.ink.primary};
    font-weight: ${uiTokens.type.weight.medium};
    text-decoration: none;
  }
  .docs-index-list a:hover {
    text-decoration: underline;
    text-underline-offset: 3px;
  }
  .docs-index-list span {
    display: -webkit-box;
    overflow: hidden;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  /* Reading content uses the library's Prose rhythm; the docs only set their
     reading size and keep headings clear of the sticky header. */
  .docs-article ${prose.root} {
    font-size: ${uiTokens.type.body};
    line-height: ${uiTokens.type.line.reading};
  }
  .docs-article ${prose.root} > :where(h2, h3, h4) {
    scroll-margin-top: 88px;
  }
  /* MDX callouts are recessed notes inside the reading flow. */
  .docs-article .mdx-callout {
    display: grid;
    gap: ${uiTokens.space.group};
    padding: 12px 16px;
    border-radius: ${uiTokens.radius.xl};
    background: ${uiTokens.surface.fill};
    color: ${uiTokens.ink.secondary};
  }
  .docs-article .mdx-callout > * {
    margin: 0;
  }
  .docs-article .mdx-callout-warning {
    background: color-mix(in srgb, ${uiTokens.status.warning} 9%, transparent);
    color: ${uiTokens.ink.primary};
  }
  .docs-article ${table.root} {
    max-width: 100%;
    font-size: ${uiTokens.type.label};
  }
  .docs-article ${table.scroller} {
    border-color: ${uiTokens.line.edge};
    background: ${uiTokens.surface.canvas};
  }
  .docs-article ${table.heading}, .docs-article ${table.cell} {
    padding: 12px 16px;
  }
  /* Previous and next pages: two quiet cards at the end of the reading column. */
  .docs-pager {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: ${uiTokens.space.group};
    /* The same column as the footer below it. */
    max-width: ${docsTokens.readingWidth};
    margin: 64px auto 0;
  }
  .docs-content-home .docs-pager {
    max-width: ${docsTokens.homeWidth};
  }
  .docs-pager + .docs-footer {
    margin-top: 40px;
  }
  .docs-pager-link {
    display: grid;
    gap: 4px;
    min-width: 0;
    padding: 14px 16px;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${uiTokens.radius.xl};
    color: ${uiTokens.ink.primary};
    text-decoration: none;
    transition: background-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  .docs-pager-link:hover {
    background: ${uiTokens.state.hover};
  }
  .docs-pager-link:focus-visible {
    outline: 2px solid ${uiTokens.state.focus};
    outline-offset: 2px;
  }
  .docs-pager-next {
    grid-column: 2;
    text-align: right;
  }
  .docs-pager-direction {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.caption};
  }
  .docs-pager-next .docs-pager-direction {
    justify-content: flex-end;
  }
  .docs-pager-title {
    overflow: hidden;
    font-weight: ${uiTokens.type.weight.medium};
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .docs-footer {
    display: flex;
    flex-wrap: wrap;
    gap: 12px;
    justify-content: space-between;
    max-width: ${docsTokens.readingWidth};
    margin: 64px auto 0;
    padding: 20px 0 28px;
    border-top: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    color: ${uiTokens.ink.secondary};
    font-size: ${uiTokens.type.micro};
  }
  .docs-content-home .docs-footer {
    max-width: ${docsTokens.homeWidth};
  }
  .docs-footer a:hover {
    color: ${uiTokens.ink.primary};
    text-decoration: underline;
  }

  @media (min-width: 1280px) {
    .docs-article:has(.docs-reference-page) {
      max-width: 928px;
    }
    .docs-reference-page > * > ${page.heading} {
      max-width: ${docsTokens.readingWidth};
    }
    .docs-reading-layout {
      grid-template-columns: minmax(0, 720px) 160px;
      gap: 48px;
      align-items: start;
    }
    .docs-sections {
      grid-column: 1;
      grid-row: 1;
    }
    .docs-toc {
      grid-column: 2;
      grid-row: 1;
      position: sticky;
      top: 96px;
    }
    .docs-toc-disclosure {
      display: none;
    }
    .docs-toc-desktop {
      display: block;
      padding-left: 16px;
      border-left: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    }
    .docs-toc-title {
      margin: 0;
      color: ${uiTokens.ink.primary};
      font-size: ${uiTokens.type.micro};
      font-weight: ${uiTokens.type.weight.medium};
    }
    .docs-content:not(.docs-content-home) :is(.docs-footer, .docs-pager) {
      max-width: 928px;
    }
  }
  @media (min-width: 1024px) {
    .docs-article:has(.docs-preview-wide) {
      max-width: 1200px;
    }
    .docs-article:has(.docs-preview-wide) .docs-reading-layout {
      grid-template-columns: minmax(0, 1fr);
    }
    .docs-article:has(.docs-preview-wide) .docs-sections,
    .docs-article:has(.docs-preview-wide) .docs-toc {
      grid-column: 1;
      grid-row: auto;
    }
    .docs-article:has(.docs-preview-wide) .docs-toc {
      position: static;
    }
    .docs-article:has(.docs-preview-wide) .docs-toc-desktop {
      display: none;
    }
    .docs-article:has(.docs-preview-wide) .docs-toc-disclosure {
      display: block;
    }
    .docs-preview-wide .docs-preview-frame-tall {
      height: 680px;
    }
  }
  @media (max-width: 1100px) {
    .docs-home-hero {
      grid-template-columns: minmax(0, 1fr);
      gap: 36px;
    }
    .docs-home-intro ${pageHeader.title} {
      max-width: 16ch;
    }
    .docs-home-route {
      padding-top: 28px;
      border-top: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    }
    .docs-home-route ol {
      display: grid;
      grid-template-columns: repeat(3, minmax(0, 1fr));
      gap: 20px;
    }
    .docs-home-route li + li {
      border-top: 0;
    }
    .docs-home-route .docs-install {
      max-width: 360px;
    }
  }
  @media (max-width: 900px) {
    body {
      background-attachment: scroll;
    }
    html {
      scroll-padding-top: 120px;
    }
    .docs-shell {
      grid-template-columns: minmax(0, 1fr);
    }
    .docs-mobile-bar {
      display: flex;
      align-items: center;
      justify-content: space-between;
      position: sticky;
      top: 0;
      z-index: 20;
      min-height: 56px;
      padding: 0 20px;
      border-bottom: ${uiTokens.line.width} solid ${uiTokens.line.divider};
      background: ${uiTokens.surface.canvas};
    }
    .docs-mobile-brand {
      display: inline-flex;
      align-items: center;
      gap: 8px;
      font-size: ${uiTokens.type.title};
      letter-spacing: -0.4px;
    }
    .docs-mobile-brand {
      color: ${uiTokens.ink.primary};
      font-weight: ${uiTokens.type.weight.semibold};
    }
    .docs-mobile-brand > img {
      width: 28px;
      height: 28px;
      object-fit: contain;
    }
    .docs-mobile-brand > span {
      color: ${uiTokens.ink.tertiary};
      font: ${uiTokens.type.micro} / ${uiTokens.type.line.micro} ${uiTokens.type.mono};
      font-weight: ${uiTokens.type.weight.regular};
      letter-spacing: 0;
    }
    .docs-navigation-toggle {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 6px;
      min-width: 44px;
      min-height: 36px;
      padding: 6px 10px;
      border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
      border-radius: ${uiTokens.radius.md};
      background: ${uiTokens.surface.canvas};
      color: ${uiTokens.ink.primary};
      font: ${uiTokens.type.caption} / ${uiTokens.type.line.caption} ${uiTokens.type.sans};
      cursor: pointer;
    }
    .docs-navigation-toggle[aria-expanded="true"] {
      background: ${uiTokens.surface.fill};
    }
    .docs-sidebar {
      position: sticky;
      top: 56px;
      z-index: 19;
      height: auto;
      max-height: calc(100dvh - 56px);
      overflow-y: auto;
      padding: 16px 20px 20px;
      box-shadow: ${uiTokens.shadow.float};
      border-right: 0;
      border-bottom: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    }
    .docs-sidebar > .docs-brand {
      display: none;
    }
    /* A narrow header keeps the trail to one line: its first and last steps. */
    .docs-header ${breadcrumb.item}:not(:first-child):not(:last-child) {
      display: none;
    }
    .docs-catalog ${sidebarContent.menuButton} {
      min-height: 40px;
    }
    .docs-header {
      height: 44px;
      min-width: 0;
      gap: 8px;
      padding-inline: 20px;
    }
    .docs-header > nav {
      min-width: 0;
      overflow: hidden;
    }
    .docs-search-open kbd {
      display: none;
    }
    .docs-content {
      padding: 32px 20px 0;
    }
    .docs-article ${pageHeader.description} {
      font-size: ${uiTokens.type.body};
    }
    .docs-article ${page.heading} {
      margin-bottom: 24px;
    }
    .docs-article ${section.title} {
      font-size: ${uiTokens.type.heading};
    }
    .docs-reading-layout {
      gap: 28px;
    }
    .docs-sections {
      gap: 36px;
    }
    .docs-home-hero {
      padding-top: 0;
      padding-bottom: 12px;
      gap: 32px;
    }
    .docs-home-eyebrow {
      margin-bottom: 20px;
    }
    .docs-home-intro ${pageHeader.title} {
      max-width: 14ch;
    }
    .docs-home-route ol {
      grid-template-columns: minmax(0, 1fr);
      gap: 0;
    }
    .docs-home-route li + li {
      border-top: ${uiTokens.line.width} solid ${uiTokens.line.divider};
    }
    .docs-package-grid {
      grid-template-columns: minmax(0, 1fr);
    }
    .docs-package-link {
      padding-block: 20px;
    }
    .docs-article ${codeBlock.content} {
      padding: 16px;
    }
    .docs-footer {
      margin-top: 48px;
      padding-bottom: 24px;
    }
  }
  @media (max-width: 640px) {
    .docs-search-open > span {
      display: none;
    }
    .docs-search-open {
      padding: 0 8px;
    }
    .docs-pager {
      grid-template-columns: minmax(0, 1fr);
    }
    .docs-pager-link {
      min-height: 44px;
    }
  }
`;

/**
 * One assembly retains the shared token identities and light/dark schemes. The site renders only
 * core components, so it adds no style family; its own rules come before the utility catalog.
 */
export const docsTheme = defineMeowtailTheme({
  tokens: [docsTokens],
  styles: [
    docsJournalTokenStyles,
    docsMeowTokenStyles,
    docsOttrTokenStyles,
    docsDoodleTokenStyles,
    docsPineTokenStyles,
    docsStyles,
    blockStyles,
  ],
});
