import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  ImageLightbox,
  ImageLightboxTrigger,
  ImageLightboxContent,
  ImageLightboxImage,
  ImageLightboxCaption,
  ImageLightboxClose,
} from "meowtail";
import { Note, Specimen, Specimens } from "./specimen";

const sample =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="640" height="360"><rect width="640" height="360" fill="#edf3fe"/><circle cx="320" cy="180" r="100" fill="#4176e6"/></svg>',
  );

export const ImageLightboxStory = defineStory({
  id: "image-lightbox",
  title: "Image Lightbox · Focused viewing",
  component: "ImageLightbox",
  group: "Content and inspection",
  groupOrder: 70,
  description: "Open a single image in a modal viewer and return focus to its trigger on close.",
  covers: ["open and close", "caption", "image failure"],
  render: () => {
    const status = signal("The preview has not been closed yet.");
    return (
      <Specimens>
        <Specimen label="Image with caption" align="start">
          <ImageLightbox
            onOpenChange={(open) => {
              if (!open) status.value = "Preview closed.";
            }}
          >
            <ImageLightboxTrigger>Open graphic</ImageLightboxTrigger>
            <ImageLightboxContent aria-label="Blue circle on a pale background">
              <ImageLightboxClose />
              <ImageLightboxImage src={sample} alt="Blue circle on a pale background" />
              <ImageLightboxCaption>A simple graphic for inspection.</ImageLightboxCaption>
            </ImageLightboxContent>
          </ImageLightbox>
          <Note>{status}</Note>
        </Specimen>
        <Specimen label="Unavailable image" align="start">
          <ImageLightbox>
            <ImageLightboxTrigger>Open unavailable image</ImageLightboxTrigger>
            <ImageLightboxContent aria-label="Unavailable image">
              <ImageLightboxClose />
              <ImageLightboxImage src="data:image/png,invalid" alt="Unavailable image" />
            </ImageLightboxContent>
          </ImageLightbox>
        </Specimen>
      </Specimens>
    );
  },
});
