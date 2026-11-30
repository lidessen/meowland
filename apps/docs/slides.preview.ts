import { createRuntime } from "meowjsx";
import { applyTheme, mountStyles } from "meowcss/web";
import { installFocusModality } from "meowtail/web";
import { createMeowtail, meowtailComponents } from "meowtail";
import { createMeowSlides } from "meowslides";
import { presentationTheme } from "meowslides/theme";
import type { PreviewEnvironment } from "meowbook";

/** The presentation environment for the documentation gallery. */
export default (({ root, onCleanup }) => {
  onCleanup(mountStyles(root.ownerDocument, presentationTheme.cssText));
  onCleanup(applyTheme(root.ownerDocument.documentElement, presentationTheme));
  onCleanup(installFocusModality(root.ownerDocument));
  return createRuntime({
    plugins: [createMeowtail({ components: meowtailComponents }), createMeowSlides()],
  });
}) satisfies PreviewEnvironment;
