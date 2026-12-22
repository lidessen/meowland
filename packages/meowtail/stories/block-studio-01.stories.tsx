import { h } from "meowjsx";
import { defineStory } from "meowbook";
import type { StudioAsset } from "meowtail";
import { StudioWorkspace } from "../blocks/studio-01";
import { BlockFrame } from "./block-frame";
import coast from "../../../examples/presentation/assets/coast-delivery.jpg";
import tone from "../../../examples/presentation/assets/quiet-tone.wav";
import panda from "../../../examples/protecting-pandas/assets/panda-cub.jpg";
import video from "../../../examples/protecting-pandas/assets/panda-observation.mp4";
import poster from "../../../examples/protecting-pandas/assets/panda-observation-poster.jpg";

const assets: StudioAsset[] = [
  {
    id: "coast",
    kind: "image",
    format: "JPEG",
    title: "Coastal study",
    src: coast,
    prompt: "Soft coastal light, layered hills and a calm maritime palette.",
    width: 2200,
    height: 1400,
    status: "Ready",
    model: "Illustration",
    createdAt: "2026-12-20",
  },
  {
    id: "panda",
    kind: "image",
    format: "JPEG",
    title: "Wildlife portrait",
    src: panda,
    prompt: "A close view of a young panda for a nature editorial.",
    width: 1728,
    height: 1152,
    status: "Ready",
    model: "Photography",
    createdAt: "2026-12-21",
  },
  {
    id: "motion",
    kind: "video",
    format: "MP4",
    title: "Wildlife observation",
    src: video,
    thumbnail: poster,
    width: 1600,
    height: 900,
    prompt: "A candid observation of a panda in its habitat.",
    status: "Ready",
    createdAt: "2026-12-21",
  },
  {
    id: "tone",
    kind: "audio",
    format: "WAV",
    title: "Quiet tone",
    src: tone,
    prompt: "A low, steady tone with a gentle fade.",
    duration: 6,
    peaks: [
      0.31,
      0.62,
      0.94,
      ...Array<number>(29).fill(1),
      0.94,
      0.88,
      0.81,
      0.75,
      0.69,
      0.63,
      0.56,
      0.5,
      0.44,
      0.37,
      0.31,
      0.25,
      0.19,
      0.12,
      0.06,
    ],
    status: "Ready",
    parameters: "220 Hz · 44.1 kHz",
    createdAt: "2026-12-22",
  },
];

export const StudioWorkspaceStory = defineStory({
  id: "block-studio-01",
  title: "Studio Workspace · Media library",
  group: "Composition examples",
  groupOrder: 110,
  description:
    "Browse media, preview images and clips, listen to audio, and assemble reference files.",
  covers: ["AssetCard", "Gallery", "Lightbox", "AudioPreview", "ReferenceUpload"],
  render: () => (
    <BlockFrame>
      <StudioWorkspace assets={assets} />
    </BlockFrame>
  ),
});
