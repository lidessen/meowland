import { css, parts, type CSSFragment } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { Markdown } from "../../components/markdown";
import type { Prose } from "../../components/prose";
import { proseOptions } from "../../components/prose.options";
import { ui } from "../utilities";
import { selectorForPart } from "../selectors";
const prosePartRefs = parts<typeof Prose>("prose");
const markdownPartRefs = parts<typeof Markdown>("markdown");
/*
 * One reading rhythm for every place long-form text lands: Prose, chat message
 * content, chat bubbles and rendered assistant markdown. Each owner keeps its
 * own type size and line height; blocks, lists, code, quotes, rules, tables and
 * links read the same everywhere, and headings step down the type ramp.
 */
const prose = selectorForPart(prosePartRefs.root);
const markdownRoot = selectorForPart(markdownPartRefs.root);
const coreScope = `:where(${prose}, ${markdownRoot})`;

/** A direct Markdown child supplies the same document blocks as native children. */
const documentBlocks = `:is(${prose}, ${prose} > :where(${markdownRoot}))`;
const proseHeadings = css`
  ${documentBlocks} > :where(h1, h2, h3, h4, h5, h6) {
    color: ${uiTokens.ink.primary};
    font-family: ${uiTokens.type.display};
    font-weight: ${uiTokens.type.weight.display};
  }
  ${documentBlocks} > :where(h1) {
    font-size: ${uiTokens.type.pageTitle};
    line-height: ${uiTokens.type.line.pageTitle};
  }
  ${documentBlocks} > :where(h2) {
    font-size: ${uiTokens.type.heading};
    line-height: ${uiTokens.type.line.heading};
  }
  ${documentBlocks} > :where(h3) {
    font-size: ${uiTokens.type.title};
    line-height: ${uiTokens.type.line.title};
  }
`;

/** Heading rhythm derived from the active theme's section and prose spacing tokens. */
export const headingSpaceBefore = `calc(${uiTokens.space.section} + ${uiTokens.space.prose} / 2)`;
export const headingSpaceAfter = `calc(${uiTokens.space.prose} / 2)`;
const gridHeadingMarginTop = `calc(${uiTokens.space.section} - ${uiTokens.space.prose} / 2)`;
const gridHeadingMarginBottom = `calc(-1 * ${uiTokens.space.prose} / 2)`;

/** The shared reading rhythm under `scope`; `afterReset` and `headings` slot in where they win. */
/* @__NO_SIDE_EFFECTS__ */
export function readingRules(
  scope: string,
  afterReset: CSSFragment | string,
  headings: CSSFragment | string,
) {
  return css`
    ${scope} > :where(p, ul, ol, pre, blockquote, h1, h2, h3, h4, h5, h6, hr, table, figure) {
      margin: 0;
    }
    ${afterReset}
    /* Headings step down the type ramp. Inside a conversation they stay compact: h2 is a title,
     h3 and h4 are semibold body. Standalone Prose is a reading page, so h2 is a heading and h3 a
     title. Grid containers already put space.prose between rows, so heading margins adjust the
     distance to section + prose/2 before and prose/2 after (26px / 12px / 6px in standard). */
    ${scope} > :where(h1, h2, h3, h4, h5, h6) {
      margin-top: ${gridHeadingMarginTop};
      font-weight: ${uiTokens.type.weight.semibold};
      letter-spacing: ${uiTokens.type.trackingTight};
    }
    ${scope} > :where(:is(h1, h2, h3, h4, h5, h6):not(:last-child)) {
      margin-bottom: ${gridHeadingMarginBottom};
    }
    ${scope} > :where(h1, h2, h3, h4, h5, h6) + :where(h1, h2, h3, h4, h5, h6) {
      margin-top: 0;
    }
    ${scope} > :where(h1, h2) {
      font-size: ${uiTokens.type.title};
      line-height: ${uiTokens.type.line.title};
    }
    ${scope} > :where(h3, h4, h5, h6) {
      font-size: ${uiTokens.type.body};
      line-height: ${uiTokens.type.line.body};
    }
    ${headings}
    ${scope} > :where(:is(h1, h2, h3, h4, h5, h6):first-child) {
      margin-top: 0;
    }
    ${scope} :where(ul) {
      list-style: disc;
    }
    ${scope} :where(ol) {
      list-style: decimal;
    }
    ${scope} :where(li ul) {
      list-style: circle;
    }
    ${scope} :where(strong, b) {
      font-weight: ${uiTokens.type.weight.semibold};
    }
    ${scope} :where(li + li) {
      margin-top: 6px;
    }
    ${scope} > :where(ul, ol) {
      padding-inline-start: 20px;
    }
    ${scope} :where(li > ul, li > ol) {
      margin-block: 4px 0;
      padding-inline-start: 1.3em;
    }
    ${scope} :where(li > p) {
      margin: 0;
    }
    ${scope} :where(:not(pre) > code) {
      padding: 2px 6px;
      border-radius: ${uiTokens.radius.md};
      background: ${uiTokens.surface.fill};
      font-family: ${uiTokens.type.mono};
      font-size: 0.93em;
    }
    /* The same recessed surface CodeBlock and output views use. */
    ${scope} > :where(pre) {
      max-width: 100%;
      overflow-x: auto;
      padding: 14px 16px;
      border: 0;
      border-radius: ${uiTokens.radius.xl};
      background: ${uiTokens.surface.fill};
      font-family: ${uiTokens.type.mono};
      font-size: ${uiTokens.type.code};
      line-height: ${uiTokens.type.line.code};
      white-space: pre;
      overflow-wrap: normal;
    }
    ${scope} > :where(pre:focus-visible) {
      ${ui.focus.ring}
    }
    ${scope} > :where(blockquote) {
      padding-inline-start: ${uiTokens.space.section};
      border-inline-start: 2px solid ${uiTokens.line.edge};
      color: ${uiTokens.ink.secondary};
      font-style: ${uiTokens.type.quoteStyle};
    }
    ${scope} > :where(hr) {
      height: 0;
      border: 0;
      border-top: ${uiTokens.line.width} solid ${uiTokens.line.divider};
    }
    ${scope} > :where(table) {
      display: block;
      max-width: 100%;
      overflow-x: auto;
      overflow-wrap: normal;
      word-break: normal;
      -webkit-overflow-scrolling: touch;
      border-collapse: collapse;
    }
    ${scope} :where(th, td) {
      padding: 6px ${uiTokens.space.group};
      border-bottom: ${uiTokens.line.width} solid ${uiTokens.line.divider};
      text-align: start;
      vertical-align: top;
      overflow-wrap: break-word;
      word-break: normal;
    }
    ${scope} :where(th) {
      color: ${uiTokens.ink.secondary};
      font-weight: ${uiTokens.type.weight.medium};
    }
    ${scope} :where(a) {
      color: ${uiTokens.accent.ink};
      text-decoration: underline;
      text-decoration-thickness: 1px;
      text-decoration-color: color-mix(in srgb, ${uiTokens.accent.ink} 55%, transparent);
      text-underline-offset: 3px;
    }
    ${scope} :where(a:hover) {
      color: ${uiTokens.ink.primary};
      text-decoration-color: ${uiTokens.ink.primary};
    }
    ${scope} :where(img) {
      max-width: 100%;
      height: auto;
    }
  `;
}

export const proseStyles = css`
  ${prose} {
    min-width: 0;
    color: ${uiTokens.ink.reading};
    font: ${uiTokens.type.readingSize} / ${uiTokens.type.line.reading} ${uiTokens.type.reading};
    overflow-wrap: anywhere;
  }
  ${prose} {
    ${proseOptions.when({ measure: "reading" })} {
      max-inline-size: ${uiTokens.layout.measure};
    }
  }
  :where(${prose}, ${markdownRoot}) {
    display: grid;
    grid-template-columns: minmax(0, 1fr);
    gap: ${uiTokens.space.prose};
  }

  ${readingRules(coreScope, "", proseHeadings)}
`;
