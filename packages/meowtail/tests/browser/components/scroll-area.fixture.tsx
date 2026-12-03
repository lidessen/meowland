import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { themeAttributes } from "meowcss";
import { createMeowtail } from "../../../src/registry/factory";
import { defineMeowtailTheme, standardOptions } from "../../../src/theme";
import {
  ScrollArea,
  ScrollAreaViewport,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaThumb,
  ScrollAreaScrollToEnd,
  createScrollAreaController,
} from "../../../src/components/scroll-area";

const theme = defineMeowtailTheme();
const controller = createScrollAreaController();
const visibility =
  (window as unknown as { scrollAreaVisibility?: "auto" | "always" | "scroll" | "hover" })
    .scrollAreaVisibility ?? "auto";
const runtime = createRuntime({ plugins: [createMeowtail()] });
const renderer = createWebRenderer(runtime);
const host = document.getElementById("host")!;
for (const [name, value] of Object.entries(
  themeAttributes(theme, standardOptions.select({ scheme: "light" })),
))
  host.setAttribute(name, value);
const style = document.createElement("style");
style.textContent = theme.cssText;
document.head.append(style);
const dispose = renderer.render(
  <ScrollArea id="area" stickToEnd controller={controller} type={visibility} scrollHideDelay={80}>
    <ScrollAreaViewport id="viewport" style="overflow-anchor:auto">
      <ScrollAreaContent id="content">
        <div style="height:600px">Content</div>
      </ScrollAreaContent>
    </ScrollAreaViewport>
    <ScrollAreaScrollbar>
      <ScrollAreaThumb id="thumb" />
    </ScrollAreaScrollbar>
    <ScrollAreaScrollbar orientation="horizontal">
      <ScrollAreaThumb id="thumb-x" />
    </ScrollAreaScrollbar>
    <ScrollAreaScrollToEnd id="end">Latest</ScrollAreaScrollToEnd>
  </ScrollArea>,
  host,
);
Object.assign(window, {
  scrollAreaController: controller,
  disposeScrollArea: () => dispose.unmount(),
});
