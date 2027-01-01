import { css, parts } from "meowcss/meowjsx";
import { uiTokens as t } from "../tokens";
import type { AssetCard } from "../../components/asset-card";
import type { Gallery } from "../../components/gallery";
import type { Lightbox } from "../../components/lightbox";
import type { AudioPreview } from "../../components/audio-preview";
import type { ReferenceUpload } from "../../components/reference-upload";

const card = parts<typeof AssetCard>("asset-card");
const gallery = parts<typeof Gallery>("gallery");
const viewer = parts<typeof Lightbox>("lightbox");
const audio = parts<typeof AudioPreview>("audio-preview");
const upload = parts<typeof ReferenceUpload>("reference-upload");

export const studioMediaStyles = css`
  ${card.root} {
    min-width: 0;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    border: ${t.line.width} solid ${t.line.edge};
    border-radius: ${t.radius.card};
    background: ${t.surface.raised};
    box-shadow: ${t.shadow.raised};
    transition:
      box-shadow ${t.motion.response} ${t.motion.ease},
      border-color ${t.motion.response} ${t.motion.ease};
  }
  ${card.root}:hover {
    border-color: ${t.line.control};
    box-shadow: ${t.shadow.action};
  }
  ${card.root}[data-selected] {
    border-color: ${t.action.primary};
    outline: 1px solid ${t.action.primary};
    outline-offset: -1px;
    box-shadow: ${t.shadow.action};
  }
  ${card.preview} {
    display: grid;
    place-items: center;
    width: 100%;
    aspect-ratio: 4 / 3;
    flex: none;
    padding: 0;
    border: 0;
    overflow: hidden;
    background: ${t.surface.fill};
    cursor: pointer;
  }
  ${card.preview}:focus-visible {
    outline: 2px solid ${t.state.focus};
    outline-offset: -3px;
  }
  ${card.preview}:active {
    opacity: 0.85;
  }
  ${card.preview}:hover {
    background: ${t.state.hover};
  }
  ${card.preview} > * {
    width: 100%;
    height: 100%;
    border-radius: 0;
  }
  ${card.preview} img, ${card.preview} video {
    width: 100%;
    height: 100%;
    object-fit: cover;
    display: block;
  }
  ${card.placeholder} {
    display: grid;
    place-items: center;
    color: ${t.ink.secondary};
  }
  ${card.copy}, ${viewer.detail}, ${audio.track}, ${upload.copy} {
    display: grid;
    gap: ${t.space.group};
    min-width: 0;
    overflow-wrap: anywhere;
  }
  ${card.copy} {
    flex: 1;
    grid-template-rows: auto auto 1fr auto;
    padding: ${t.space.insetInline};
  }
  ${card.title} {
    font-size: ${t.type.title};
    font-weight: ${t.type.weight.semibold};
  }
  ${card.prompt} {
    overflow-wrap: anywhere;
  }
  ${gallery.root}, ${upload.root} {
    display: grid;
    gap: ${t.space.section};
    min-width: 0;
  }
  ${gallery.filters} {
    display: flex;
    flex-wrap: wrap;
    gap: ${t.space.group};
    align-items: center;
  }
  ${gallery.filters} > * {
    flex: 1 1 145px;
    min-width: 0;
  }
  ${gallery.filter} {
    appearance: none;
    min-height: ${t.control.regular};
    padding-inline: ${t.control.fieldInset} 34px;
    border: ${t.line.width} solid ${t.line.control};
    border-radius: ${t.radius.field};
    color: ${t.ink.primary};
    background-color: ${t.surface.raised};
    background-image: ${t.glyph.selectChevron};
    background-position: right 10px center;
    background-size: 14px 14px;
    background-repeat: no-repeat;
    text-overflow: ellipsis;
    cursor: pointer;
  }
  ${gallery.filter}:dir(rtl) {
    background-position: left 10px center;
  }
  ${gallery.grid} {
    display: grid;
    grid-template-columns: repeat(auto-fill, minmax(min(100%, 220px), 1fr));
    gap: ${t.space.section};
  }
  ${gallery.grid}[hidden], ${gallery.empty}[hidden] {
    display: none;
  }
  ${gallery.empty} {
    padding: ${t.space.panel};
    text-align: center;
    background: ${t.surface.fill};
    border-radius: ${t.radius.panel};
    color: ${t.ink.secondary};
  }
  ${viewer.root}[open] {
    width: min(960px, calc(100vw - 24px));
    max-height: calc(100dvh - 24px);
    overflow: auto;
    padding: ${t.space.panel};
  }
  ${viewer.detail} {
    margin-top: ${t.space.section};
    gap: ${t.space.section};
  }
  ${viewer.summary} {
    display: grid;
    gap: ${t.space.group};
    overflow-wrap: anywhere;
    padding-block: ${t.space.group};
    border-bottom: ${t.line.width} solid ${t.line.edge};
  }
  ${viewer.metadata} {
    display: grid;
    gap: ${t.space.group};
    padding: ${t.space.insetInline};
    border-radius: ${t.radius.card};
    background: ${t.surface.fill};
  }
  ${viewer.field} {
    display: grid;
    grid-template-columns: minmax(90px, 0.3fr) minmax(0, 1fr);
    gap: ${t.space.group};
  }
  ${viewer.field} dt {
    color: ${t.ink.secondary};
    font-size: ${t.type.caption};
  }
  ${viewer.field} dd {
    overflow-wrap: anywhere;
  }
  ${viewer.media} {
    display: grid;
    place-items: center;
    min-height: 120px;
    background: ${t.surface.fill};
    border-radius: ${t.radius.card};
    overflow: auto;
  }
  ${viewer.media} img, ${viewer.media} video {
    width: 100%;
    height: min(50dvh, 520px);
    object-fit: contain;
  }
  ${viewer.media}[data-zoom] img {
    width: 100%;
    height: auto;
  }
  ${audio.root} {
    display: flex;
    align-items: center;
    gap: ${t.space.section};
    padding: ${t.space.insetInline};
    border: ${t.line.width} solid ${t.line.edge};
    border-radius: ${t.radius.card};
    background: ${t.surface.raised};
    min-width: 0;
    width: 100%;
  }
  ${audio.track} {
    flex: 1;
  }
  ${audio.waveform} {
    display: flex;
    align-items: center;
    gap: 2px;
    height: 32px;
    min-width: 0;
    overflow: hidden;
  }
  ${audio.bar} {
    flex: 1;
    min-width: 0;
    border-radius: ${t.radius.sm};
    background: ${t.line.control};
  }
  ${audio.bar}[data-played] {
    background: ${t.action.primary};
  }
  ${audio.timeline} {
    position: relative;
    min-width: 0;
  }
  ${audio.timeline}[data-peaks] ${audio.scrubber} {
    position: absolute;
    inset: 0;
    height: 100%;
    margin: 0;
    appearance: none;
    background: transparent;
  }
  ${audio.timeline}[data-peaks] ${audio.scrubber}::-webkit-slider-thumb {
    appearance: none;
    width: 4px;
    height: 32px;
    border-radius: ${t.radius.sm};
    background: ${t.action.primary};
  }
  ${audio.timeline}[data-peaks] ${audio.scrubber}::-moz-range-thumb {
    width: 4px;
    height: 32px;
    border: 0;
    border-radius: ${t.radius.sm};
    background: ${t.action.primary};
  }
  ${audio.timeline}:focus-within {
    outline: 2px solid ${t.state.focus};
    outline-offset: 3px;
    border-radius: ${t.radius.sm};
  }
  ${audio.scrubber} {
    width: 100%;
    min-width: 0;
    height: 24px;
    accent-color: ${t.action.primary};
    appearance: auto;
    cursor: pointer;
  }
  ${audio.scrubber}:disabled {
    cursor: default;
  }
  ${upload.drop} {
    display: grid;
    justify-items: center;
    gap: ${t.space.group};
    text-align: center;
    padding: ${t.space.panel};
    border: ${t.line.width} dashed ${t.line.control};
    border-radius: ${t.radius.card};
    background: ${t.surface.fill};
  }
  ${upload.drop}:hover {
    background: ${t.state.hover};
    border-color: ${t.action.primary};
  }
  ${upload.drop}[data-dragging] {
    border-color: ${t.action.primary};
    background: ${t.accent.soft};
    outline: 2px solid ${t.action.primary};
    outline-offset: -2px;
  }
  ${upload.error} {
    color: ${t.status.danger};
    background: ${t.status.dangerSoft};
    padding: ${t.space.insetInline};
    border-radius: ${t.radius.field};
    overflow-wrap: anywhere;
  }
  ${upload.list} {
    display: grid;
    gap: ${t.space.group};
  }
  ${upload.item} {
    display: flex;
    align-items: center;
    gap: ${t.space.group};
    padding: ${t.space.group};
    border: ${t.line.width} solid ${t.line.edge};
    border-radius: ${t.radius.card};
  }
  ${upload.item} > :first-child:not(${upload.copy}) {
    width: 56px;
    height: 56px;
    flex: none;
  }
  ${upload.copy} {
    flex: 1;
    min-width: 0;
  }
  @media (max-width: 480px) {
    ${gallery.filters} {
      display: grid;
      grid-template-columns: repeat(2, minmax(0, 1fr));
    }
    ${gallery.filters} > :first-child {
      grid-column: 1 / -1;
    }
  }
  @media (forced-colors: active) {
    ${gallery.filter} {
      appearance: auto;
      background-image: none;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${card.root} {
      transition: none;
    }
  }
`;
