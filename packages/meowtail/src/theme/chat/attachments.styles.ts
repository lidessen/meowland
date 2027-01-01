import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import { chatTokens } from "./tokens";
import type { Attachments } from "../../chat/attachments";
import type { PromptInput } from "../../chat/prompt-input";
import type { ImagePreview } from "../../components/image-preview";
import { ui } from "../utilities";
const attachmentsPartRefs = parts<typeof Attachments>("attachments");
const promptInputPartRefs = parts<typeof PromptInput>("prompt-input");
const imagePreviewPartRefs = parts<typeof ImagePreview>("image-preview");
export const attachmentsStyles = css`
  /* Inherit the host's chat palette; do not reset it at the attachment root. */

  ${attachmentsPartRefs.root} {
    display: flex;
    flex-wrap: wrap;
    align-items: flex-start;
    gap: 8px;
    margin-top: ${uiTokens.space.section};
  }

  ${attachmentsPartRefs.image} {
    display: block;
    width: fit-content;
    max-width: min(220px, 100%);
    overflow: hidden;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${chatTokens.bubbleRadius};
    min-width: 44px;
    min-height: 44px;
    background: ${uiTokens.state.hover};
    padding: 0;
    cursor: zoom-in;
  }

  ${attachmentsPartRefs.preview} {
    display: block;
    width: auto;
    height: auto;
    max-width: min(220px, 100%);
    max-height: 220px;
    object-fit: contain;
  }

  ${attachmentsPartRefs.file} {
    display: inline-flex;
    min-width: 0;
    max-width: 100%;
    box-sizing: border-box;
    width: 240px;
    min-height: 64px;
    align-items: center;
    gap: 10px;
    padding: 8px 12px;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-radius: ${chatTokens.bubbleRadius};
    /* An object in the conversation: a raised card, not a fill. */
    background: ${uiTokens.surface.raised};
    color: ${uiTokens.ink.primary};
    text-decoration: none;
  }

  ${attachmentsPartRefs.file}:hover {
    color: ${uiTokens.ink.primary};
  }

  ${attachmentsPartRefs.icon} {
    display: grid;
    width: 28px;
    height: 28px;
    flex: 0 0 auto;
    place-items: center;
    border-radius: ${uiTokens.radius.lg};
    background: transparent;
    color: ${uiTokens.status.info};
    font-size: ${uiTokens.type.caption};
  }

  ${attachmentsPartRefs.details} {
    display: grid;
    flex: 1;
    min-width: 0;
    gap: 0;
  }

  ${attachmentsPartRefs.size} {
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  ${attachmentsPartRefs.name} {
    max-width: 190px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
    font-size: ${uiTokens.type.body};
    font-weight: ${uiTokens.type.weight.medium};
    line-height: ${uiTokens.type.line.body};
  }

  ${attachmentsPartRefs.size} {
    color: ${uiTokens.ink.tertiary};
    font-size: ${uiTokens.type.caption};
    line-height: ${uiTokens.type.line.caption};
  }
  ${attachmentsPartRefs.entry} {
    position: relative;
    display: flex;
    min-width: 0;
    align-items: center;
    gap: ${uiTokens.space.group};
    max-width: 100%;
  }
  ${attachmentsPartRefs.remove} {
    position: absolute;
    top: 6px;
    right: 6px;
    display: grid;
    place-items: center;
    flex: none;
    width: 18px;
    height: 18px;
    padding: 0;
    border: 1px solid transparent;
    border-radius: ${uiTokens.radius.full};
    corner-shape: round;
    background: ${uiTokens.ink.primary};
    color: ${uiTokens.action.onPrimary};
    opacity: 0;
    transition: opacity ${uiTokens.motion.response} ${uiTokens.motion.ease};
    cursor: pointer;
  }
  ${attachmentsPartRefs.entry}:hover ${attachmentsPartRefs.remove},
  ${attachmentsPartRefs.entry}:focus-within ${attachmentsPartRefs.remove} {
    opacity: 1;
  }
  ${attachmentsPartRefs.entry}:has(${attachmentsPartRefs.remove}):is(:hover, :focus-within) ${attachmentsPartRefs.name} {
    padding-inline-end: 18px;
  }
  ${attachmentsPartRefs.remove} svg {
    width: ${uiTokens.icon.size};
    height: ${uiTokens.icon.size};
  }
  ${attachmentsPartRefs.entry}[data-kind="image"] ${attachmentsPartRefs.remove} {
    position: absolute;
    top: 4px;
    right: 4px;
    width: 18px;
    height: 18px;
    border-radius: ${uiTokens.radius.full};
    corner-shape: round;
    background: ${uiTokens.ink.primary};
    color: ${uiTokens.action.onPrimary};
    box-shadow: none;
  }
  ${attachmentsPartRefs.remove}:focus-visible {
    ${ui.focus.ring}
  }
  @media (hover: hover) {
    ${attachmentsPartRefs.remove}:hover {
      background: ${uiTokens.action.primaryHover};
      color: ${uiTokens.action.onPrimary};
    }
  }
  /* A file with a preview reads as one split control: the card opens or downloads, its joined
  end segment previews. */
  ${attachmentsPartRefs.entry}:has(> ${attachmentsPartRefs.previewButton}) {
    align-items: stretch;
    gap: 0;
  }
  ${attachmentsPartRefs.file}:has(+ ${attachmentsPartRefs.previewButton}) {
    border-start-end-radius: 0;
    border-end-end-radius: 0;
  }
  ${attachmentsPartRefs.previewButton} {
    flex: 0 0 auto;
    border: ${uiTokens.line.width} solid ${uiTokens.line.edge};
    border-inline-start: 0;
    background: ${uiTokens.surface.raised};
    color: ${uiTokens.ink.secondary};
    padding: 0 ${uiTokens.control.inset};
    border-radius: 0 ${chatTokens.bubbleRadius} ${chatTokens.bubbleRadius} 0;
    font: inherit;
    font-size: ${uiTokens.type.caption};
    cursor: pointer;
    min-height: ${uiTokens.control.regular};
    transition:
      background-color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      box-shadow ${uiTokens.motion.settle} ${uiTokens.motion.ease};
  }
  @media (hover: hover) {
    ${attachmentsPartRefs.previewButton}:hover:not(:disabled) {
      background-image: linear-gradient(${uiTokens.state.hover}, ${uiTokens.state.hover});
      color: ${uiTokens.ink.primary};
    }
  }
  ${attachmentsPartRefs.previewButton}:active:not(:disabled) {
    background-image: linear-gradient(${uiTokens.state.active}, ${uiTokens.state.active});
    box-shadow: ${uiTokens.shadow.pressed};
    transition-duration: ${uiTokens.motion.instant};
  }
  ${attachmentsPartRefs.previewButton}:focus-visible {
    ${ui.focus.ring}
  }
  ${attachmentsPartRefs.root} {
    font-family: ${uiTokens.type.sans};
  }
  ${attachmentsPartRefs.file} {
    transition:
      border-color ${uiTokens.motion.response} ${uiTokens.motion.ease},
      background-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  ${attachmentsPartRefs.file}:hover {
    /* The hover overlay sits on the raised card instead of replacing it. */
    background-image: linear-gradient(${uiTokens.state.hover}, ${uiTokens.state.hover});
  }
  ${attachmentsPartRefs.image}:focus-visible,
  ${attachmentsPartRefs.file}:focus-visible {
    ${ui.focus.ring}
  }
  ${attachmentsPartRefs.icon} svg {
    width: 28px;
    height: 28px;
  }
  @media (pointer: coarse) {
    ${attachmentsPartRefs.remove},
    ${attachmentsPartRefs.entry}[data-kind="image"] ${attachmentsPartRefs.remove} {
      min-height: 44px;
      min-width: 44px;
      opacity: 1;
    }
    ${attachmentsPartRefs.file},
    ${attachmentsPartRefs.previewButton} {
      min-height: 44px;
      min-width: 44px;
      box-sizing: border-box;
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${attachmentsPartRefs.remove},
    ${attachmentsPartRefs.file},
    ${attachmentsPartRefs.previewButton} {
      transition: none;
    }
  }
  /* Composer thumbnails form a rail; sent-message media retains its natural preview. */
  ${promptInputPartRefs.attachments} ${attachmentsPartRefs.root} {
    margin-top: 0;
    flex-wrap: nowrap;
    gap: 10px;
    overflow-x: auto;
    scrollbar-width: none;
  }
  ${promptInputPartRefs.attachments} ${attachmentsPartRefs.root}::-webkit-scrollbar {
    display: none;
  }
  ${promptInputPartRefs.attachments} ${attachmentsPartRefs.entry} {
    flex: none;
  }
  ${promptInputPartRefs.attachments} ${attachmentsPartRefs.file} {
    border-radius: ${uiTokens.radius.xl};
  }
  ${promptInputPartRefs.attachments} ${attachmentsPartRefs.image},
  ${promptInputPartRefs.attachments} ${attachmentsPartRefs.preview} {
    width: 64px;
    height: 64px;
    max-width: 64px;
    max-height: 64px;
    object-fit: cover;
  }
  /* The 64px tile is a thumbnail: the preview fills it and crops; the lightbox shows the whole image. */
  ${promptInputPartRefs.attachments} ${attachmentsPartRefs.preview} > ${imagePreviewPartRefs.root} {
    width: 100%;
    height: 100%;
  }
  ${promptInputPartRefs.attachments} ${attachmentsPartRefs.preview} > ${imagePreviewPartRefs.root} > ${imagePreviewPartRefs.image} {
    object-fit: cover;
  }
  ${promptInputPartRefs.attachments} ${attachmentsPartRefs.file}:has(+ ${attachmentsPartRefs.previewButton}) {
    border-start-end-radius: 0;
    border-end-end-radius: 0;
  }
  ${promptInputPartRefs.attachments} ${attachmentsPartRefs.previewButton} {
    border-start-end-radius: ${uiTokens.radius.xl};
    border-end-end-radius: ${uiTokens.radius.xl};
  }
`;
