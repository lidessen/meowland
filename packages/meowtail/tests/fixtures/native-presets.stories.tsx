import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogClose,
  Drawer,
  createDrawerController,
  DrawerTrigger,
  DrawerContent,
  DrawerClose,
  ImageLightbox,
  ImageLightboxTrigger,
  ImageLightboxContent,
  ImageLightboxImage,
  ImageLightboxCaption,
  ImageLightboxClose,
  PageFrame,
  PageFrameHeader,
} from "meowtail";

const image =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="60" height="40"><rect width="60" height="40" fill="blue"/></svg>',
  );
export const NativePresetsStory = defineStory({
  id: "native-presets",
  title: "Dialog presets · state and dismissal",
  component: "Drawer",
  render() {
    const drawer = signal(false),
      lightbox = signal(false),
      block = signal(false);
    const src = signal("data:image/png,invalid");
    const alt = signal("Unavailable image");
    const changes = signal("None");
    const controller = createDrawerController();
    let returnTarget: HTMLButtonElement | undefined;
    return (
      <div>
        <Button
          onAction={() => {
            block.value = !block.value;
          }}
        >
          Toggle refusal
        </Button>
        <Drawer
          open={drawer}
          onOpenChange={(next, details) => {
            changes.value = `${details.reason}:${details.source}`;
            if (!next && block.value) details.cancel();
            else drawer.value = next;
          }}
        >
          <DrawerTrigger>Open drawer</DrawerTrigger>
          <DrawerContent aria-label="Test navigation">
            <PageFrame variant="workspace" scrollOwner="layout">
              <PageFrameHeader>
                <DrawerClose>Close drawer</DrawerClose>
              </PageFrameHeader>

              <Dialog>
                <DialogTrigger>Open nested dialog</DialogTrigger>
                <DialogContent aria-label="Nested dialog">
                  <DialogClose>Close nested dialog</DialogClose>
                </DialogContent>
              </Dialog>
              <p>Navigation content</p>
            </PageFrame>
          </DrawerContent>
        </Drawer>
        <ImageLightbox
          open={lightbox}
          onOpenChange={(next, details) => {
            changes.value = `${details.reason}:${details.source}`;
            if (!next && block.value) details.cancel();
            else lightbox.value = next;
          }}
        >
          <ImageLightboxTrigger>Open image</ImageLightboxTrigger>
          <ImageLightboxContent aria-label="Test image">
            <ImageLightboxClose />
            <ImageLightboxImage src={src} alt={alt} />
            <ImageLightboxCaption>Caption text</ImageLightboxCaption>
            <Button
              onAction={() => {
                src.value = image;
                alt.value = "Blue image";
              }}
            >
              Load image
            </Button>
          </ImageLightboxContent>
        </ImageLightbox>
        <Button
          ref={(element: HTMLButtonElement) => {
            returnTarget = element;
          }}
        >
          Chosen focus target
        </Button>
        <Button
          onAction={() => {
            void controller.open({ anchor: returnTarget });
          }}
        >
          Open controller drawer
        </Button>
        <Drawer controller={controller}>
          <DrawerContent aria-label="Controller drawer">
            <DrawerClose>Close controller drawer</DrawerClose>
          </DrawerContent>
        </Drawer>
        <output aria-label="Last change">{changes}</output>
      </div>
    );
  },
});
