import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createAgentBridge } from "../../../src/agent/bridge";
import { Dialog, DialogContent } from "../../../src/components/dialog";
import { Drawer, DrawerContent, DrawerTitle } from "../../../src/components/drawer";
import {
  ImageLightbox,
  ImageLightboxContent,
  ImageLightboxImage,
  ImageLightboxCaption,
} from "../../../src/components/image-lightbox";
import { mountComponent } from "./mount";

test("preset content keeps authored title and caption references during static rendering", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <Drawer>
      <DrawerContent keepMounted id="drawer-body">
        <DrawerTitle id="navigation-title">Navigation</DrawerTitle>
      </DrawerContent>
    </Drawer>,
  );
  expect(html).toContain('aria-labelledby="navigation-title"');
  expect(html).toContain('id="drawer-body"');
  const image = createWebRenderer(createRuntime()).renderToHtml(
    <ImageLightbox>
      <ImageLightboxContent keepMounted aria-label="Image">
        <ImageLightboxImage src="/image.png" alt="Example" />
        <ImageLightboxCaption id="image-caption">Caption</ImageLightboxCaption>
      </ImageLightboxContent>
    </ImageLightbox>,
  );
  expect(image).toContain('aria-describedby="image-caption"');
  expect(image).toContain('alt="Example"');
});

test("preset and nested Dialog agent requests use each owner's cancellable state", async () => {
  const changes: string[] = [];
  const view = mountComponent(
    <Drawer
      onOpenChange={(_next, details) => {
        changes.push(`drawer:${details.source}`);
        details.cancel();
      }}
    >
      <Dialog
        onOpenChange={(_next, details) => {
          changes.push(`dialog:${details.source}`);
          details.cancel();
        }}
      >
        <DialogContent keepMounted aria-label="Nested" />
      </Dialog>
    </Drawer>,
  );
  const bridge = createAgentBridge({ root: view.host });
  const entries = bridge.snapshot();
  const drawer = entries.find((entry) => entry.part === "drawer")!;
  const nested = entries.find((entry) => entry.part === "dialog")!;
  expect(drawer.actions).toContain("open");
  expect(nested.actions).toContain("open");
  await expect(bridge.act({ targetRef: drawer.ref, type: "open" })).rejects.toThrow("refused");
  await expect(bridge.act({ targetRef: nested.ref, type: "open" })).rejects.toThrow("refused");
  expect(changes).toEqual(["drawer:agent", "dialog:agent"]);
  view.unmount();
});

test("lightbox exposes its own cancellable agent action", async () => {
  const changes: string[] = [];
  const view = mountComponent(
    <ImageLightbox
      onOpenChange={(_next, details) => {
        changes.push(details.source);
        details.cancel();
      }}
    >
      <ImageLightboxContent keepMounted aria-label="Image" />
    </ImageLightbox>,
  );
  const bridge = createAgentBridge({ root: view.host });
  const lightbox = bridge.snapshot().find((entry) => entry.part === "image-lightbox")!;
  expect(lightbox.actions).toContain("open");
  await expect(bridge.act({ targetRef: lightbox.ref, type: "open" })).rejects.toThrow("refused");
  expect(changes).toEqual(["agent"]);
  view.unmount();
});

test("a controlled dialog without a change handler refuses agent writes", async () => {
  const view = mountComponent(
    <Dialog open={false}>
      <DialogContent keepMounted aria-label="Controlled" />
    </Dialog>,
  );
  const bridge = createAgentBridge({ root: view.host });
  const dialog = bridge.snapshot().find((entry) => entry.part === "dialog")!;
  await expect(bridge.act({ targetRef: dialog.ref, type: "setOpen", value: true })).rejects.toThrow(
    "refused",
  );
  view.unmount();
});
