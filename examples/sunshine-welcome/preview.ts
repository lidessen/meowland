import { createRuntime } from "meowjsx";
import { createMeowtail } from "meowtail/registry";

import { presentationOptions, presentationTheme } from "meowslides/theme";
import { applyTheme, mountStyles } from "meowcss/web";
import { installFocusModality } from "meowtail/web";
import type { PreviewEnvironment } from "meowbook";
import { lessonCss } from "./lesson.styles";
export default (({ root, onCleanup }) => {
  root.style.height = "100dvh";
  onCleanup(() => {
    root.style.removeProperty("height");
  });
  onCleanup(mountStyles(root.ownerDocument, presentationTheme.cssText + lessonCss));
  onCleanup(installFocusModality(root.ownerDocument));
  onCleanup(
    applyTheme(
      root.ownerDocument.documentElement,
      presentationTheme,
      presentationOptions.select({ scheme: "light" }),
    ),
  );
  return createRuntime({
    plugins: [createMeowtail()],
  });
}) satisfies PreviewEnvironment;
