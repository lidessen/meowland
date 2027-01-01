import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";
import type { ImageLightbox } from "../../components/image-lightbox";
import { ui } from "../utilities";
const imageLightboxPartRefs = parts<typeof ImageLightbox>("image-lightbox");
export const imageLightboxStyles = css`
  ${imageLightboxPartRefs.trigger} {
    border: 1px solid ${uiTokens.line.control};
    border-radius: ${uiTokens.radius.lg};
    padding: 6px 12px;
    background: ${uiTokens.surface.overlay};
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.body} / ${uiTokens.type.line.body} ${uiTokens.type.sans};
    cursor: pointer;
  }
  ${imageLightboxPartRefs.content} {
    width: min(1600px, calc(100vw - 80px));
    max-width: none;
    max-height: calc(100dvh - 80px);
    box-sizing: border-box;
    padding: 0;
    border: 0;
    border-radius: 0;
    overflow: visible;
    background: transparent;
    color: ${uiTokens.inverse.ink};
    box-shadow: none;
  }
  ${imageLightboxPartRefs.content}[open] {
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: center;
  }
  ${imageLightboxPartRefs.content}::backdrop {
    background: ${uiTokens.surface.scrim};
  }
  ${imageLightboxPartRefs.image} {
    width: 100%;
    max-height: calc(100dvh - 140px);
    border-radius: ${uiTokens.radius.xl};
    background: ${uiTokens.surface.raised};
    box-shadow: ${uiTokens.shadow.float};
  }
  ${imageLightboxPartRefs.caption} {
    margin: ${uiTokens.space.group} 0 0;
    padding: 4px 12px;
    border-radius: ${uiTokens.radius.md};
    background: ${uiTokens.inverse.surface};
    color: ${uiTokens.inverse.ink};
    font: ${uiTokens.type.body} / ${uiTokens.type.line.body} ${uiTokens.type.sans};
    text-align: center;
  }
  ${imageLightboxPartRefs.close} {
    position: fixed;
    right: 20px;
    top: 20px;
    display: grid;
    place-items: center;
    width: ${uiTokens.control.regular};
    height: ${uiTokens.control.regular};
    border: 1px solid ${uiTokens.line.divider};
    border-radius: ${uiTokens.radius.full};
    background: ${uiTokens.surface.raised};
    color: ${uiTokens.ink.primary};
    font: ${uiTokens.type.pageTitle} / 1 ${uiTokens.type.sans};
    cursor: pointer;
    transition: background-color ${uiTokens.motion.response} ${uiTokens.motion.ease};
  }
  @media (hover: hover) {
    ${imageLightboxPartRefs.close}:hover {
      background-image: linear-gradient(${uiTokens.state.hover}, ${uiTokens.state.hover});
    }
  }
  ${imageLightboxPartRefs.close}:active {
    background-image: linear-gradient(${uiTokens.state.active}, ${uiTokens.state.active});
  }
  @media (pointer: coarse) {
    ${imageLightboxPartRefs.close} {
      width: ${uiTokens.control.large};
      height: ${uiTokens.control.large};
    }
  }
  @media (prefers-reduced-motion: reduce) {
    ${imageLightboxPartRefs.close} {
      transition: none;
    }
  }
  ${imageLightboxPartRefs.close}:focus-visible, ${imageLightboxPartRefs.trigger}:focus-visible {
    ${ui.focus.ring}
  }
`;
