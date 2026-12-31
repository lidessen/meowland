import { h, defaultRuntime } from "meowjsx";
import { render } from "meowjsx/web";
import { createMeowtail } from "meowtail/registry";

import { standardOptions, defineMeowtailTheme, chatStyles } from "meowtail/theme";
import { applyTheme, mountStyles } from "meowcss/web";
import { patternStyles } from "./styles";
import { ComposerPage } from "./pages/composer-page";
import { MobilePage } from "./pages/mobile-page";

const theme = defineMeowtailTheme({ families: [chatStyles] });
const uninstallUI = defaultRuntime.use(createMeowtail());

const root = document.querySelector<HTMLElement>("#app");
if (!root) throw new Error("Missing pattern-layer mount point");

const page = new URLSearchParams(location.search).get("page") === "mobile" ? "mobile" : "composer";
const restoreTheme = applyTheme(
  document.documentElement,
  theme,
  standardOptions.select({ scheme: page === "composer" ? "dark" : "light" }),
);
const removeStyles = mountStyles(document, theme.cssText + patternStyles.text);

const view =
  page === "mobile" ? (
    <MobilePage />
  ) : (
    <div className="pl-stage">
      <ComposerPage />
    </div>
  );

const mounted = render(view, root);

window.addEventListener(
  "pagehide",
  () => {
    mounted.unmount();
    uninstallUI();
    removeStyles();
    restoreTheme();
  },
  { once: true },
);
