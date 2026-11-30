import { css } from "meowcss/meowjsx";
import { logoTokens, uiTokens } from "./tokens";
import { ui } from "./utilities";
import { pageAttribute } from "../shared/page-attribute";
export const cornerShapeStyles = css`
  @supports (corner-shape: superellipse(1.5)) {
    :where([data-meowui-part]),
    :where([data-meowui-part])::before,
    :where([data-meowui-part])::after {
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
  /* A themed page: the document takes the canvas and tells the browser its scheme, so native
     controls, scrollbars and the overscroll area match instead of leaving a white page around a
     dark one. Only the theme plugin marks a page; an embedded region keeps its host's ground. */
  :where(html[${pageAttribute}][data-meowui-scope]) {
    background-color: ${uiTokens.surface.canvas};
    background-image: ${uiTokens.canvas.wash};
    background-attachment: fixed;
    color-scheme: light;
  }
  :where(html[${pageAttribute}][data-meowui-color-scheme="dark"]) {
    color-scheme: dark;
  }
  :where(html[${pageAttribute}][data-meowui-color-scheme="auto"]) {
    color-scheme: light dark;
  }
  :where(
    [data-meowui-theme-root="meowui"],
    [data-meowui-theme-root="meowui"] *,
    [data-meowui-theme-root="meowui"] ::before,
    [data-meowui-theme-root="meowui"] ::after
  ) {
    box-sizing: border-box;
    margin: 0;
    padding: 0;
    border: 0 solid ${uiTokens.line.edge};
  }
  /* Browsers center a dialog with auto margins; the reset above must not pin it to a corner. */
  :where([data-meowui-theme-root="meowui"] dialog) {
    margin: auto;
  }
  :where([data-meowui-theme-root="meowui"] :is(h1, h2, h3, h4, h5, h6)) {
    font-size: inherit;
    font-weight: inherit;
  }
  :where([data-meowui-theme-root="meowui"] a) {
    color: inherit;
    text-decoration: inherit;
  }
  :where([data-meowui-theme-root="meowui"] :is(ol, ul, menu)) {
    list-style: none;
  }
  :where([data-meowui-theme-root="meowui"] :is(img, video, canvas, audio, iframe, embed, object)) {
    display: block;
    vertical-align: middle;
  }
  :where([data-meowui-theme-root="meowui"] table) {
    border-collapse: collapse;
    text-indent: 0;
  }
  :where([data-meowui-theme-root="meowui"] hr) {
    height: 0;
    color: inherit;
    border-top-width: ${uiTokens.line.width};
  }
  :where([data-meowui-theme-root="meowui"] :is(button, input, select, textarea, optgroup)) {
    color: inherit;
    background-color: transparent;
    border-radius: 0;
  }
  :where([data-meowui-theme-root="meowui"] :is(input, textarea))::placeholder {
    color: ${uiTokens.ink.tertiary};
    opacity: 1;
  }
  :where([data-meowui-theme-root="meowui"] textarea) {
    resize: vertical;
  }
  :where([data-meowui-theme-root="meowui"] [hidden]:not([hidden="until-found"])) {
    display: none !important;
  }
  :where([data-meowui-theme-root="meowui"]) ::selection {
    background-color: ${uiTokens.canvas.selection};
  }
  :where([data-meowui-theme-root="meowui"] :is(img, video)) {
    max-width: 100%;
  }
  :where([data-meowui-theme-root="meowui"] :is(img, video):not([height])) {
    height: auto;
  }
  :where([data-meowui-theme-root="meowui"] :is(code, kbd, samp, pre)) {
    font-family: ${uiTokens.type.mono};
  }
  :where([data-meowui-theme-root="meowui"] :is(button, input, select, textarea, optgroup)) {
    font: inherit;
    letter-spacing: inherit;
  }
  :where([data-meowui-theme-root="meowui"] :focus-visible) {
    ${ui.focus.ring}
  }
  /* After a tap the reader needs no ring: browsers disagree on :focus-visible, and Safari matches
     it when script moves focus, so the ring lands on what was just touched. With the focus
     modality tracker from meowtail/web, pointer input hides every outline ring until the next
     keystroke; text entry keeps its focus state, since the caret's field must stay marked.
     !important because each family's own ring is more specific than this floor. Tailwind's
     \`focus-visible:ring-*\` paints with box-shadow through these properties, so they go too. */
  :where([data-meowui-focus-modality="pointer"])
  :where([data-meowui-theme-root="meowui"], [data-meowui-theme-root="meowui"] *):focus-visible:not(${textEntry}) {
    outline: none !important;
    --tw-ring-shadow: 0 0 #0000 !important;
    --tw-ring-offset-shadow: 0 0 #0000 !important;
  }
  /* Mobile Safari outlines tapped targets; every control here shows its own pressed or checked
     state instead. The property inherits, so the root covers parts and host elements alike. */
  :where([data-meowui-theme-root="meowui"]) {
    -webkit-tap-highlight-color: transparent;
  }
  /* One quiet scrollbar for every scroll region: a thin control-line thumb on no track. */
  :where([data-meowui-theme-root="meowui"], [data-meowui-theme-root="meowui"] *) {
    scrollbar-width: thin;
    scrollbar-color: ${uiTokens.line.control} transparent;
  }
`;

export const baseStyles = css`
  /* Establish UI typography at an entry root without resetting an author's
     typography when a nested region changes its theme or appearance. */
  :where([data-meowui-theme-root="meowui"]:not([data-meowui-theme-root] *)) {
    font-family: ${uiTokens.type.sans};
    font-size: ${uiTokens.type.body};
    line-height: ${uiTokens.type.leading};
  }
  /* Unlike typography, ink must resolve again at a local appearance boundary. */
  :where(
    [data-meowui-theme-root="meowui"],
    [data-meowui-theme-root="meowui"]
      [data-meowui-scope]:not([data-meowui-theme-root]:not([data-meowui-theme-root="meowui"]))
  ) {
    color: ${uiTokens.ink.primary};
  }
  :where([data-meowui-theme-root="meowui"]) {
    -webkit-font-smoothing: antialiased;
    -moz-osx-font-smoothing: grayscale;
    text-autospace: normal;
  }
  .meow-icon {
    flex-shrink: 0;
    vertical-align: middle;
    stroke-width: ${uiTokens.icon.stroke};
  }
  .meowland-mark-silhouette {
    fill: var(${logoTokens.ink.name}, currentColor);
  }
`;
