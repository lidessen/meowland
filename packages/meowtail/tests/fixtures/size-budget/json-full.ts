import { createMeowtailCatalog } from "meowtail/json";
import { mountJsonFilterPanel } from "./json-filter-panel";

const catalog = createMeowtailCatalog();

/** Full JSON catalog entry point: AssistantView, Button, Input and Stack. */
export function mountJsonFilterFull(root: HTMLElement): () => void {
  return mountJsonFilterPanel(root, catalog);
}
