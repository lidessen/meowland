import { createRuntime, h } from "meowjsx";
import type { PreviewEnvironment } from "../../src";
import { createMeowtail } from "meowtail/registry";
import { defineMeowtailTheme } from "meowtail/theme";
import { applyTheme, mountStyles } from "meowcss/web";

const theme = defineMeowtailTheme();
function PreviewContainer({ children }: { children?: import("meowjsx").Child }) {
  return h("div", { "data-default-container": true }, children);
}
export default (({ root, setContainer, onCleanup }) => {
  setContainer((children) => h(PreviewContainer, {}, children));
  onCleanup(mountStyles(root.ownerDocument, theme.cssText));
  onCleanup(applyTheme(root.ownerDocument.documentElement, theme));
  return createRuntime({ plugins: [createMeowtail()] });
}) satisfies PreviewEnvironment;
