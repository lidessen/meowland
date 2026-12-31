import { createRuntime } from "meowjsx";
import { createMeowtail } from "meowtail/registry";
import { chatStyles, defineMeowtailTheme, standardOptions } from "meowtail/theme";
import { installFocusModality } from "meowtail/web";
import { applyTheme, mountStyles } from "meowcss/web";
import type { PreviewEnvironment } from "../types";

/**
 * Meowbook's standard preview, used when a config names no `preview`: a fresh runtime with the
 * Meowtail components, a Meowtail theme on the document and focus modality. Stories are arbitrary,
 * so the theme carries the core and the chat family. A project with its own theme, host components
 * or providers writes its own preview instead.
 */
const theme = defineMeowtailTheme({ families: [chatStyles] });

const preview: PreviewEnvironment = ({ root, onCleanup }) => {
  const document = root.ownerDocument;
  // `applyTheme` rewrites every theme attribute, so the scheme the canvas already named (the
  // gallery's `scheme` parameter) is passed on as the selection. Under capture there is none and
  // `auto` follows `prefers-color-scheme`.
  const named = document.documentElement.getAttribute("data-meowcss-color-scheme");
  const scheme = named === "light" || named === "dark" ? named : "auto";
  onCleanup(mountStyles(document, theme.cssText));
  onCleanup(applyTheme(document.documentElement, theme, standardOptions.select({ scheme })));
  onCleanup(installFocusModality(document));
  return createRuntime({ plugins: [createMeowtail()] });
};
export default preview;
