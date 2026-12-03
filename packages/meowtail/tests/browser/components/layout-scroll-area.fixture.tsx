import { createRuntime, defaultRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { themeAttributes } from "meowcss";
import { createMeowtail } from "../../../src/registry/factory";
import { standardOptions, defineMeowtailTheme } from "../../../src/theme";
import { PageFrame, PageFrameHeader, PageFrameFooter } from "../../../src/components/page-frame";
import { mountRegionLayout } from "../../../src/components/region-layout";

const theme = defineMeowtailTheme();
const plugin = createMeowtail();
defaultRuntime.use(plugin);
const host = document.getElementById("host")!;
for (const [name, value] of Object.entries(
  themeAttributes(theme, standardOptions.select({ scheme: "light" })),
))
  host.setAttribute(name, value);
const stylesheet = document.createElement("style");
stylesheet.textContent = theme.cssText;
document.head.append(stylesheet);
const owner = signal<"content" | "layout">("content");
const frameHost = document.createElement("div");
host.append(frameHost);
const frame = createWebRenderer(createRuntime({ plugins: [plugin] })).render(
  <PageFrame variant="workspace" scrollOwner={owner} style="height:180px;width:320px">
    <PageFrameHeader>
      <h2>Header</h2>
    </PageFrameHeader>
    <PageFrameFooter>
      <button>Footer</button>
    </PageFrameFooter>

    <div id="frame-child" style="height:40px;min-height:40px">
      Frame content
    </div>
  </PageFrame>,
  frameHost,
);
const layout = {
  areas: [["layout", "content"]],
  columns: ["fill", "fill"],
  rows: ["fill"],
  regions: { layout: { scrollOwner: "layout" }, content: { scrollOwner: "content" } },
} as const;
const regionHost = document.createElement("div");
regionHost.style.cssText = "width:600px;height:180px";
host.append(regionHost);
const regions = mountRegionLayout(regionHost, layout, {
  labels: { regions: { layout: "Layout region", content: "Content region" } },
});
const shadowHost = document.createElement("div");
shadowHost.style.cssText = "width:600px;height:180px";
host.append(shadowHost);
const shadow = mountRegionLayout(shadowHost, layout, { isolateContent: true });
Object.assign(window, { owner, frame, regions, shadow });
