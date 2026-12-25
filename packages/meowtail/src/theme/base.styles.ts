import { css } from "meowcss/meowjsx";
import { uiTokens, type ResponsiveTypeScale, type ResponsiveTypeStep } from "./tokens";
import { ui } from "./utilities";
import { pageAttribute } from "../shared/page-attribute";

const themeRootSelector =
  ':where([data-meowcss-theme="meowtail"], :scope[data-meowcss-theme="meowtail"])';

function typeDeclarations(step: ResponsiveTypeStep): string {
  const entries: readonly (readonly [string, string | undefined])[] = [
    [uiTokens.type.pageTitle.name, step.pageTitle],
    [uiTokens.type.line.pageTitle.name, step.line?.pageTitle],
    [uiTokens.type.heading.name, step.heading],
    [uiTokens.type.line.heading.name, step.line?.heading],
    [uiTokens.type.title.name, step.title],
    [uiTokens.type.line.title.name, step.line?.title],
    [uiTokens.type.hero.name, step.hero],
    [uiTokens.type.line.hero.name, step.line?.hero],
    [uiTokens.type.readingSize.name, step.readingSize],
    [uiTokens.type.line.reading.name, step.line?.reading],
  ];
  return entries
    .filter((entry): entry is readonly [string, string] => entry[1] !== undefined)
    .map(([name, value]) => `      ${name}: ${value};`)
    .join("\n");
}

/** Emits a theme's responsive heading and reading type overrides before the shared floor. */
/* @__NO_SIDE_EFFECTS__ */
export function responsiveTypeStyles(scale: ResponsiveTypeScale) {
  const narrow = typeDeclarations(scale.narrow);
  const medium = typeDeclarations(scale.medium);
  const blocks = [
    narrow && `  @media (max-width: 640px) {\n    ${themeRootSelector} {\n${narrow}\n    }\n  }`,
    medium &&
      `  @media (min-width: 641px) and (max-width: 1024px) {\n    ${themeRootSelector} {\n${medium}\n    }\n  }`,
  ].filter(Boolean);
  return css`
    ${blocks.join("\n")}
  `;
}
export const cornerShapeStyles = css`
  @supports (corner-shape: superellipse(1.5)) {
    :where([data-slot]),
    :where([data-slot])::before,
    :where([data-slot])::after {
      corner-shape: superellipse(1.5);
    }
  }
`;

/* The floor for anything inside a Meowland region, library part or host element. It is
   Meowland's preflight: the reset Tailwind and shadcn code expects (no browser margins or
   padding, borders that are solid and 0 wide until a utility sets a width, headings and links in
   the surrounding type, bare lists, block media, controls without browser paint) plus Meowland's
   own floor: border-box sizing, edges in the theme's line color, code in the mono face, one
   keyboard focus outline and no tap highlight. It is first in the theme and has zero
   specificity, so every family rule, utility and host rule overrides it. Reading content takes
   Prose, which restores headings, lists and spacing. */
/** Elements that take typed text: they keep their focus state whatever moved focus there. */
export const textEntry = [
  'input:not([type="button"], [type="checkbox"], [type="color"], [type="file"], [type="image"], [type="radio"], [type="range"], [type="reset"], [type="submit"])',
  "textarea",
  "select",
  '[contenteditable]:not([contenteditable="false"])',
  '[role="textbox"]',
].join(", ");

export const foundationStyles = css`
  @media (max-width: 640px) {
    :where([data-meowcss-theme="meowtail"], :scope[data-meowcss-theme="meowtail"]) {
      ${uiTokens.space.panel.name}: 16px;
      ${uiTokens.space.section.name}: 16px;
      ${uiTokens.space.pageInline.name}: 16px;
      ${uiTokens.space.pageBlock.name}: 20px;
      ${uiTokens.space.insetInline.name}: 14px;
      ${uiTokens.space.insetBlock.name}: 10px;
      ${uiTokens.radius.dialog.name}: 16px;
      ${uiTokens.radius.panel.name}: 12px;
    }
  }
  @media (min-width: 641px) and (max-width: 1024px) {
    :where([data-meowcss-theme="meowtail"], :scope[data-meowcss-theme="meowtail"]) {
      ${String(uiTokens.space.pageInline).slice(4, -1)}: 28px;
      ${String(uiTokens.space.pageBlock).slice(4, -1)}: 28px;
      ${String(uiTokens.space.panel).slice(4, -1)}: 20px;
      ${String(uiTokens.space.section).slice(4, -1)}: 18px;
    }
  }
  @media (max-width: 1024px) and (pointer: coarse) {
    :where([data-meowcss-theme="meowtail"], :scope[data-meowcss-theme="meowtail"]) {
      ${uiTokens.control.small.name}: 32px;
      ${uiTokens.control.regular.name}: 38px;
    }
  }
  /* A themed page: the document takes the canvas and tells the browser its scheme, so native
     controls, scrollbars and the overscroll area match instead of leaving a white page around a
     dark one. Only the theme plugin marks a page; an embedded region keeps its host's ground. */
  :where(html[${pageAttribute}][data-meowcss-scope], :scope:is(html[${pageAttribute}][data-meowcss-scope])) {
    background-color: ${uiTokens.surface.canvas};
    background-image: ${uiTokens.canvas.wash};
    background-attachment: fixed;
    color-scheme: light;
  }
  :where(html[${pageAttribute}][data-meowcss-color-scheme="dark"], :scope:is(html[${pageAttribute}][data-meowcss-color-scheme="dark"])) {
    color-scheme: dark;
  }
  :where(html[${pageAttribute}][data-meowcss-color-scheme="auto"], :scope:is(html[${pageAttribute}][data-meowcss-color-scheme="auto"])) {
    color-scheme: light dark;
  }
  :where(
    [data-meowcss-theme="meowtail"],
    :scope[data-meowcss-theme="meowtail"],
    [data-meowcss-theme="meowtail"] *,
    [data-meowcss-theme="meowtail"] ::before,
    [data-meowcss-theme="meowtail"] ::after
  ) {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    border: 0 solid ${uiTokens.line.edge};
  }
  /* Browsers center a dialog with auto margins; the reset above must not pin it to a corner. */
  :where([data-meowcss-theme="meowtail"] dialog) {
    margin: auto;
  }
  :where([data-meowcss-theme="meowtail"] :is(h1, h2, h3, h4, h5, h6)) {
    font-size: inherit;
    font-weight: inherit;
  }
  :where([data-meowcss-theme="meowtail"] a) {
    color: inherit;
    text-decoration: inherit;
  }
  :where([data-meowcss-theme="meowtail"] :is(ol, ul, menu)) {
    list-style: none;
  }
  :where([data-meowcss-theme="meowtail"] :is(img, video, canvas, audio, iframe, embed, object)) {
    display: block;
    vertical-align: middle;
  }
  :where([data-meowcss-theme="meowtail"] table) {
    border-collapse: collapse;
    text-indent: 0;
  }
  :where([data-meowcss-theme="meowtail"] hr) {
    height: 0;
    color: inherit;
    border-top-width: ${uiTokens.line.width};
  }
  :where([data-meowcss-theme="meowtail"] :is(button, input, select, textarea, optgroup)) {
    color: inherit;
    background-color: transparent;
    border-radius: 0;
  }
  :where([data-meowcss-theme="meowtail"] :is(input, textarea))::placeholder {
    color: ${uiTokens.ink.tertiary};
    opacity: 1;
  }
  :where([data-meowcss-theme="meowtail"] textarea) {
    resize: vertical;
  }
  :where([data-meowcss-theme="meowtail"] [hidden]:not([hidden="until-found"])) {
    display: none !important;
  }
  :where([data-meowcss-theme="meowtail"]) ::selection {
    background-color: ${uiTokens.canvas.selection};
  }
  :where([data-meowcss-theme="meowtail"] :is(img, video)) {
    max-width: 100%;
  }
  :where([data-meowcss-theme="meowtail"] :is(img, video):not([height])) {
    height: auto;
  }
  :where([data-meowcss-theme="meowtail"] :is(code, kbd, samp, pre)) {
    font-family: ${uiTokens.type.mono};
  }
  :where([data-meowcss-theme="meowtail"] :is(button, input, select, textarea, optgroup)) {
    font: inherit;
    letter-spacing: inherit;
  }
  :where([data-meowcss-theme="meowtail"] :focus-visible) {
    ${ui.focus.ring}
  }
  /* After a tap the reader needs no ring: browsers disagree on :focus-visible, and Safari matches
     it when script moves focus, so the ring lands on what was just touched. With the focus
     modality tracker from meowtail/web, pointer input hides every outline ring until the next
     keystroke; text entry keeps its focus state, since the caret's field must stay marked.
     !important because each family's own ring is more specific than this floor. Tailwind's
     \`focus-visible:ring-*\` paints with box-shadow through these properties, so they go too. */
  :where([data-meowtail-focus-modality="pointer"])
  :where([data-meowcss-theme="meowtail"], :scope[data-meowcss-theme="meowtail"], [data-meowcss-theme="meowtail"] *):focus-visible:not(${textEntry}) {
    outline: none !important;
    --tw-ring-shadow: 0 0 #0000 !important;
    --tw-ring-offset-shadow: 0 0 #0000 !important;
  }
  /* Mobile Safari outlines tapped targets; every control here shows its own pressed or checked
     state instead. The property inherits, so the root covers parts and host elements alike. */
  :where([data-meowcss-theme="meowtail"], :scope[data-meowcss-theme="meowtail"]) {
    -webkit-tap-highlight-color: transparent;
  }
  /* One quiet scrollbar for every scroll region: a thin control-line thumb on no track. */
  :where([data-meowcss-theme="meowtail"], :scope[data-meowcss-theme="meowtail"], [data-meowcss-theme="meowtail"] *) {
    scrollbar-width: thin;
    scrollbar-color: ${uiTokens.line.control} transparent;
  }
`;

export const baseStyles = css`
  /* Establish UI typography at an entry root without resetting an author's
     typography when a nested region changes its theme or appearance. */
  :where(
    [data-meowcss-theme="meowtail"]:not([data-meowcss-theme] *),
    :scope[data-meowcss-theme="meowtail"]:not([data-meowcss-theme] *)
  ) {
    font-family: ${uiTokens.type.sans};
    font-size: ${uiTokens.type.body};
    line-height: ${uiTokens.type.leading};
  }
  /* Unlike typography, ink must resolve again at a local appearance boundary. */
  :where(
    [data-meowcss-theme="meowtail"],
    :scope[data-meowcss-theme="meowtail"],
    [data-meowcss-theme="meowtail"]
      [data-meowcss-scope]:not([data-meowcss-theme]:not([data-meowcss-theme="meowtail"]))
  ) {
    color: ${uiTokens.ink.primary};
  }
  :where([data-meowcss-theme="meowtail"], :scope[data-meowcss-theme="meowtail"]) {
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    text-autospace: normal;
  }
  .meow-icon {
    flex-shrink: 0;
    vertical-align: middle;
    stroke-width: ${uiTokens.icon.stroke};
  }
`;
