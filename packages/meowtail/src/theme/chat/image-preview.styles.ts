import { css, parts } from "meowcss/meowjsx";
import type { Attachments } from "../../chat/attachments";
import type { PromptInput } from "../../chat/prompt-input";
import type { ImagePreview } from "../../components/image-preview";
const attachmentsPartRefs = parts<typeof Attachments>("attachments");
const promptInputPartRefs = parts<typeof PromptInput>("prompt-input");
const imagePreviewPartRefs = parts<typeof ImagePreview>("image-preview");

/** How an image preview sits in a chat attachment and in the composer's attachment tray. */
export const chatImagePreviewStyles = css`
  ${attachmentsPartRefs.preview} > ${imagePreviewPartRefs.root} {
    width: 220px;
    max-width: 100%;
    height: 180px;
    border-radius: 0;
    background: transparent;
  }
  /* A loaded attachment takes the image's own proportions inside the 220 × 180 bounds, so the
     seat hugs the picture: no letterbox bars and no crop. Loading and failure keep the fixed
     frame so their status has room. The composer's 64px tile keeps its square crop. */
  ${attachmentsPartRefs.preview} > ${imagePreviewPartRefs.root}[data-image-state="ready"] {
    width: auto;
    height: auto;
  }
  ${attachmentsPartRefs.preview} > ${imagePreviewPartRefs.root}[data-image-state="ready"] > ${imagePreviewPartRefs.image} {
    width: auto;
    height: auto;
    /* A plain length: a percentage here would drop out of the entry's intrinsic width. */
    max-width: 220px;
    max-height: 180px;
  }
  ${promptInputPartRefs.attachments} ${attachmentsPartRefs.preview} > ${imagePreviewPartRefs.root}[data-image-state="ready"] {
    width: 100%;
    height: 100%;
  }
  ${promptInputPartRefs.attachments} ${attachmentsPartRefs.preview} > ${imagePreviewPartRefs.root}[data-image-state="ready"] > ${imagePreviewPartRefs.image} {
    width: 100%;
    height: 100%;
    max-width: none;
    max-height: none;
  }
`;
