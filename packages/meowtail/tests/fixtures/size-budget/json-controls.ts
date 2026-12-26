import { createMeowtailControlsCatalog } from "meowtail/json";
import { mountJsonFilterPanel } from "./json-filter-panel";

const catalog = createMeowtailControlsCatalog();

/** Controls-only JSON catalog entry point: Button, Input and Stack. */
export function mountJsonFilterControls(root: HTMLElement): () => void {
  return mountJsonFilterPanel(root, catalog);
}
