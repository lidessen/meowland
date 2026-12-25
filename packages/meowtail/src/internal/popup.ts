import { createPopupEngine, type PopupEngineOptions } from "./popup-engine";
import { createPopupPosition } from "./popup-position";

export {
  readPopupAnchor,
  registerPopupShortcut,
  shortcutLayerPriority,
  type PopupAnchor,
  type PopupEngineOptions,
  type PopupVirtualAnchor,
} from "./popup-engine";

export function createPopup(options: PopupEngineOptions) {
  return createPopupEngine(options, createPopupPosition);
}
