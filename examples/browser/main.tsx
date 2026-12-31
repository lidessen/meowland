import { defaultRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { render } from "meowjsx/web";
import { Button, Card } from "meowtail";
import { createMeowtail } from "meowtail/registry";
import { defineMeowtailTheme } from "meowtail/theme";
import { applyTheme, mountStyles } from "meowcss/web";
import { installFocusModality } from "meowtail/web";

const theme = defineMeowtailTheme();
const root = document.querySelector("#app");
if (!root) throw new Error("Example mount point is missing");
const count = signal(0);
const uninstall = defaultRuntime.use(createMeowtail());
installFocusModality(document);
const restoreTheme = applyTheme(document.documentElement, theme);
const removeStyles = mountStyles(document, theme.cssText);
const mounted = render(
  <Card>
    <h1>Meowland package example</h1>
    <p>This page consumes only the public package entries.</p>
    <p>
      Count: <output>{count}</output>
    </p>
    <Button onClick={() => count.update((value) => value + 1)}>Increment</Button>
  </Card>,
  root,
);
window.addEventListener(
  "pagehide",
  () => {
    mounted.unmount();
    removeStyles();
    restoreTheme();
    uninstall();
  },
  { once: true },
);
