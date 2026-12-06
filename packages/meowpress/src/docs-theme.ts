import { css } from "meowcss/meowjsx";
import { defineMeowtailTheme, standardPreset, uiTokens as t } from "meowtail/theme";

export const DEFAULT_DOCS_STYLESHEET = "docs-theme.css";
export const docsStyles = css`
  *,
  *::before,
  *::after {
    box-sizing: border-box;
  }
  body {
    margin: 0;
    background: ${t.surface.canvas};
    color: ${t.ink.primary};
    font-family: ${t.type.sans};
    -webkit-font-smoothing: antialiased;
  }
  .docs-header {
    border-bottom: ${t.line.width} solid ${t.line.edge};
    background: ${t.surface.canvas};
    position: sticky;
    top: 0;
    z-index: 20;
  }
  .docs-header-inner {
    max-width: 1120px;
    margin: 0 auto;
    padding: 0 24px;
    min-height: 56px;
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 24px;
  }
  .docs-header-left {
    display: flex;
    align-items: center;
    gap: 24px;
    min-width: 0;
    flex-wrap: wrap;
  }
  .docs-brand {
    display: inline-flex;
    align-items: center;
    gap: 10px;
    font-weight: ${t.type.weight.semibold};
    color: ${t.ink.primary};
    text-decoration: none;
    white-space: nowrap;
  }
  .docs-brand img {
    width: 24px;
    height: 24px;
    border-radius: 6px;
    display: block;
  }
  .docs-nav {
    display: flex;
    align-items: center;
    flex-wrap: wrap;
    gap: 16px;
  }
  .docs-nav a,
  .docs-header-right a,
  .docs-footer-inner a,
  .docs-agent-links a {
    color: ${t.ink.secondary};
    text-decoration: none;
    font-size: ${t.type.label};
  }
  .docs-nav a:hover,
  .docs-header-right a:hover,
  .docs-footer-inner a:hover,
  .docs-agent-links a:hover,
  .docs-hero-link:hover {
    color: ${t.accent.ink};
    text-decoration: underline;
    text-underline-offset: 0.25em;
  }
  .docs-nav a[aria-current="page"] {
    color: ${t.accent.ink};
  }
  .docs-header-right {
    display: flex;
    align-items: center;
    gap: 16px;
    flex-shrink: 0;
  }
  .docs-utility-link {
    display: inline-flex;
    align-items: center;
    gap: 6px;
  }
  .docs-utility-link svg {
    width: 16px;
    height: 16px;
    flex-shrink: 0;
  }
  .docs-locale-switch {
    display: inline-flex;
    align-items: center;
    gap: 4px;
  }
  .docs-locale-switch a {
    border: 1px solid ${t.line.control};
    border-radius: 999px;
    padding: 4px 12px;
    font-size: ${t.type.caption};
  }
  .docs-locale-switch a[aria-current="true"] {
    background: ${t.surface.fill};
    color: ${t.ink.primary};
  }
  .docs-home {
    max-width: 1040px;
    margin: 0 auto;
    padding: 56px 24px 80px;
  }
  .docs-hero-logo {
    width: 72px;
    height: 72px;
    border-radius: 16px;
    border: 1px solid ${t.line.edge};
    background: ${t.surface.raised};
    padding: 6px;
    object-fit: contain;
    display: block;
    margin-bottom: 20px;
  }
  .docs-hero h1 {
    font-size: ${t.type.hero};
    line-height: ${t.type.line.hero};
    letter-spacing: -0.02em;
    margin: 0 0 12px;
  }
  .docs-hero-lead {
    font-size: ${t.type.title};
    color: ${t.ink.secondary};
    max-width: 68ch;
    margin: 0 0 24px;
  }
  .docs-install {
    margin: 0 0 24px;
    padding: 16px 20px;
    max-width: 100%;
    background: ${t.surface.raised};
    border: 1px solid ${t.line.edge};
    border-radius: 10px;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    font-family: ${t.type.mono};
    font-size: ${t.type.label};
    line-height: 1.6;
  }
  .docs-hero-actions {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    gap: 12px;
  }
  .docs-hero-link {
    color: ${t.ink.secondary};
    font-size: ${t.type.body};
    text-decoration: none;
    padding: 6px 4px;
  }
  .docs-section {
    margin-top: 56px;
  }
  .docs-section h2 {
    font-size: ${t.type.heading};
    margin: 0 0 20px;
  }
  .docs-features {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
    gap: 16px;
  }
  .docs-feature-card {
    background: ${t.surface.raised};
    border: 1px solid ${t.line.edge};
    border-radius: 12px;
    padding: 20px;
  }
  .docs-feature-card h3 {
    margin: 0 0 8px;
  }
  .docs-feature-card p {
    margin: 0;
    color: ${t.ink.secondary};
  }
  .docs-directory {
    display: grid;
    grid-template-columns: repeat(auto-fit, minmax(210px, 1fr));
    gap: 28px 24px;
  }
  .docs-directory-group h3 {
    font-size: ${t.type.label};
    font-weight: ${t.type.weight.semibold};
    color: ${t.ink.primary};
    margin: 0 0 10px;
  }
  .docs-directory-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .docs-directory-list a {
    display: block;
    color: ${t.ink.secondary};
    text-decoration: none;
    font-size: ${t.type.label};
    line-height: 1.45;
  }
  .docs-directory-list a:hover {
    color: ${t.accent.ink};
    text-decoration: underline;
    text-underline-offset: 0.25em;
  }
  .docs-agent-links {
    margin-top: 20px;
    font-size: ${t.type.label};
    color: ${t.ink.tertiary};
    display: flex;
    flex-wrap: wrap;
    gap: 16px;
  }
  .docs-layout {
    max-width: 1120px;
    margin: 0 auto;
    padding: 32px 24px 80px;
    display: grid;
    grid-template-columns: 240px minmax(0, 1fr);
    gap: 48px;
    align-items: start;
  }
  .docs-sidebar {
    position: sticky;
    top: 80px;
    max-height: calc(100vh - 104px);
    overflow-y: auto;
    padding-inline-end: 8px;
  }
  .docs-sidebar-mobile {
    display: none;
  }
  .docs-sidebar-desktop {
    display: block;
  }
  .docs-toc {
    display: none;
  }
  .docs-toc-heading {
    font-size: ${t.type.label};
    margin: 0 0 12px;
  }
  .docs-toc-list {
    list-style: none;
    padding: 0;
    margin: 0;
  }
  .docs-toc-list a {
    display: block;
    padding: 4px 0;
    color: ${t.ink.secondary};
    text-decoration: none;
    font-size: ${t.type.label};
  }
  .docs-toc-list [data-level="3"] {
    padding-inline-start: 16px;
  }
  .docs-article :is(h1, h2, h3, h4, h5, h6)[id] {
    scroll-margin-top: 80px;
  }
  .docs-code-block {
    border: 1px solid ${t.line.edge};
    border-radius: 10px;
    overflow: hidden;
    margin: 20px 0;
  }
  .docs-code-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 8px 16px;
    border-bottom: 1px solid ${t.line.edge};
    background: ${t.surface.fill};
  }
  .docs-code-lang {
    font-size: ${t.type.caption};
    color: ${t.ink.secondary};
  }
  .docs-code-copy {
    cursor: pointer;
    color: ${t.ink.secondary};
    background: transparent;
    border: 0;
    font-size: ${t.type.caption};
  }
  .docs-code-block pre,
  .docs-article .docs-code-block pre,
  .docs-article [data-slot="prose"] .docs-code-block pre {
    margin: 0;
    border: 0;
    border-radius: 0;
  }
  .docs-sidebar-group + .docs-sidebar-group {
    margin-top: 20px;
  }
  .docs-sidebar-heading {
    font-size: ${t.type.caption};
    font-weight: ${t.type.weight.semibold};
    color: ${t.ink.tertiary};
    text-transform: uppercase;
    letter-spacing: 0.04em;
    margin: 0 0 8px;
    padding: 0 10px;
  }
  .docs-sidebar-list {
    list-style: none;
    margin: 0;
    padding: 0;
    display: flex;
    flex-direction: column;
    gap: 2px;
  }
  .docs-sidebar-list a {
    display: block;
    padding: 6px 10px;
    border-radius: 6px;
    color: ${t.ink.secondary};
    text-decoration: none;
    font-size: ${t.type.label};
    line-height: 1.4;
  }
  .docs-sidebar-list a:hover {
    background: ${t.state.hover};
    color: ${t.ink.primary};
  }
  .docs-sidebar-list a[aria-current="page"] {
    background: ${t.surface.fill};
    color: ${t.ink.primary};
    font-weight: ${t.type.weight.semibold};
  }
  .docs-article {
    min-width: 0;
    max-width: 76ch;
  }
  .docs-article-header {
    margin-bottom: 24px;
    padding-bottom: 16px;
    border-bottom: 1px solid ${t.line.edge};
  }
  .docs-article-header h1 {
    margin: 0 0 10px;
    font-size: ${t.type.pageTitle};
    line-height: ${t.type.line.pageTitle};
  }
  .docs-raw-link {
    font-size: ${t.type.caption};
    color: ${t.ink.secondary};
    text-decoration: none;
  }
  .docs-raw-link:hover {
    color: ${t.accent.ink};
    text-decoration: underline;
  }
  .docs-article code,
  .docs-article [data-slot="prose"] code {
    background: ${t.surface.fill};
    border: 1px solid ${t.line.edge};
    border-radius: 5px;
    padding: 0.15em 0.4em;
    font-family: ${t.type.mono};
    font-size: 0.875em;
  }
  .docs-article pre,
  .docs-article [data-slot="prose"] pre {
    --meowtail-code-foreground: ${t.ink.primary};
    --meowtail-code-background: ${t.surface.raised};
    --meowtail-code-token-constant: var(--code-highlight-constant);
    --meowtail-code-token-string: var(--code-highlight-string);
    --meowtail-code-token-comment: var(--code-highlight-comment);
    --meowtail-code-token-keyword: var(--code-highlight-keyword);
    --meowtail-code-token-parameter: var(--code-highlight-parameter);
    --meowtail-code-token-function: var(--code-highlight-function);
    --meowtail-code-token-string-expression: var(--code-highlight-string-expression);
    --meowtail-code-token-punctuation: var(--code-highlight-punctuation);
    --meowtail-code-token-link: var(--code-highlight-link);
    background: ${t.surface.raised};
    border: 1px solid ${t.line.edge};
    border-radius: 10px;
    padding: 16px 20px;
    overflow-x: auto;
  }
  .docs-article pre code,
  .docs-article [data-slot="prose"] pre code {
    background: none;
    border: 0;
    padding: 0;
    font-size: ${t.type.label};
    line-height: 1.6;
  }
  .docs-table-wrap {
    width: 100%;
    max-width: 100%;
    overflow-x: auto;
    -webkit-overflow-scrolling: touch;
    margin: 20px 0;
  }
  .docs-article table,
  .docs-article [data-slot="prose"] table {
    width: 100%;
    border-collapse: collapse;
    margin: 20px 0;
    overflow-wrap: normal;
    word-break: normal;
    font-size: ${t.type.label};
    line-height: 1.55;
  }
  .docs-article .docs-table-wrap > table,
  .docs-article [data-slot="prose"] .docs-table-wrap > table {
    display: table;
    width: 100%;
    max-width: none;
    overflow-x: visible;
    margin: 0;
  }
  .docs-article th,
  .docs-article td,
  .docs-article [data-slot="prose"] th,
  .docs-article [data-slot="prose"] td {
    padding: 10px 12px;
    border: 1px solid ${t.line.divider};
    text-align: start;
    vertical-align: top;
    overflow-wrap: break-word;
    word-break: normal;
  }
  .docs-article th,
  .docs-article [data-slot="prose"] th {
    background: ${t.surface.fill};
    color: ${t.ink.primary};
    font-weight: ${t.type.weight.semibold};
  }
  .docs-article blockquote,
  .docs-article [data-slot="prose"] blockquote {
    margin: 20px 0;
    padding: 4px 0 4px 16px;
    border-left: 3px solid ${t.line.control};
    color: ${t.ink.secondary};
  }
  .docs-article img,
  .docs-article [data-slot="prose"] img {
    max-width: 100%;
    height: auto;
    border-radius: 8px;
  }
  .docs-pager {
    margin-top: 48px;
    padding-top: 24px;
    border-top: 1px solid ${t.line.edge};
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 16px;
  }
  .docs-pager-link {
    display: flex;
    flex-direction: column;
    gap: 4px;
    padding: 14px 16px;
    border: 1px solid ${t.line.edge};
    border-radius: 10px;
    background: ${t.surface.raised};
    text-decoration: none;
  }
  .docs-pager-link:hover {
    border-color: ${t.line.controlHover};
  }
  .docs-pager-next {
    grid-column: 2;
    text-align: end;
    align-items: flex-end;
  }
  .docs-pager-label {
    font-size: ${t.type.caption};
    color: ${t.ink.tertiary};
  }
  .docs-pager-title {
    font-size: ${t.type.label};
    font-weight: ${t.type.weight.semibold};
    color: ${t.ink.primary};
  }
  .docs-footer {
    border-top: ${t.line.width} solid ${t.line.edge};
  }
  .docs-footer-inner {
    max-width: 1120px;
    margin: 0 auto;
    padding: 24px;
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 16px;
    font-size: ${t.type.caption};
    color: ${t.ink.tertiary};
  }
  @media (min-width: 1200px) {
    .docs-layout[data-has-toc="true"] {
      max-width: 1320px;
      grid-template-columns: 240px minmax(0, 1fr) 210px;
      gap: 40px;
    }
    .docs-toc {
      display: block;
      position: sticky;
      top: 80px;
      max-height: calc(100vh - 104px);
      overflow-y: auto;
    }
  }
  @media (max-width: 860px) {
    .docs-sidebar-desktop {
      display: none;
    }
    .docs-sidebar-mobile {
      display: block;
    }
    .docs-sidebar-toggle {
      list-style: none;
      display: flex;
      align-items: center;
      justify-content: space-between;
      cursor: pointer;
      border: 1px solid ${t.line.edge};
      border-radius: 8px;
      padding: 10px 12px;
    }
    .docs-sidebar-toggle::-webkit-details-marker {
      display: none;
    }
    .docs-sidebar-toggle::after {
      content: "▾";
    }
    .docs-sidebar-mobile[open] .docs-sidebar-toggle::after {
      content: "▴";
    }
    .docs-sidebar-body {
      padding-top: 16px;
    }
    .docs-article th,
    .docs-article td,
    .docs-article [data-slot="prose"] th,
    .docs-article [data-slot="prose"] td {
      min-width: 9rem;
      padding: 8px 10px;
    }
    .docs-article th:first-child,
    .docs-article td:first-child,
    .docs-article [data-slot="prose"] th:first-child,
    .docs-article [data-slot="prose"] td:first-child {
      min-width: 8rem;
    }
    .docs-layout {
      grid-template-columns: minmax(0, 1fr);
      gap: 24px;
    }
    .docs-sidebar {
      position: static;
      max-height: none;
      padding: 0;
      border: 0;
    }
    .docs-pager {
      grid-template-columns: minmax(0, 1fr);
    }
    .docs-pager-next {
      grid-column: auto;
    }
  }
  @media (max-width: 820px) {
    .docs-article :is(h1, h2, h3, h4, h5, h6)[id] {
      scroll-margin-top: 120px;
    }
    .docs-header-inner {
      padding: 10px 16px;
      min-height: 0;
      gap: 10px 12px;
      flex-wrap: wrap;
    }
    .docs-header-left {
      display: contents;
    }
    .docs-brand {
      order: 1;
    }
    .docs-header-right {
      order: 2;
      margin-inline-start: auto;
      gap: 10px;
    }
    .docs-nav {
      order: 3;
      flex: 1 0 100%;
      flex-wrap: nowrap;
      overflow-x: auto;
      -webkit-overflow-scrolling: touch;
      scrollbar-width: none;
      white-space: nowrap;
      padding-top: 8px;
      border-top: ${t.line.width} solid ${t.line.divider};
      gap: 16px;
    }
    .docs-nav::-webkit-scrollbar {
      display: none;
    }
  }
  @media (max-width: 480px) {
    .docs-header-inner {
      padding: 8px 14px;
      gap: 8px 10px;
    }
    .docs-header-right {
      gap: 8px;
    }
    .docs-locale-switch a {
      padding: 3px 9px;
    }
  }
`;
export const docsTheme = defineMeowtailTheme({ preset: standardPreset, styles: [docsStyles] });
