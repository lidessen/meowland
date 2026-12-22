import { resolve } from "node:path";
import { defineConfig } from "meowbook";
import { readFamilies, catalogStoryLabel } from "meowbook/catalog";
import { blockCategories, blocks } from "../../packages/meowtail/blocks/catalog";

const root = resolve(import.meta.dir, "../..");

/**
 * Gallery over the shared UI library: only Meowtail scenes and the Meowtail preview.
 * Product scenes and the product preview live in apps/meowland/web/workshop.
 * The repo-wide combination is a separate tool config that depends on both sides.
 */
export default defineConfig({
  root,
  taxonomy: {
    families: await readFamilies(root),
    blockCategories,
    blocks,
    blockDirectory: "packages/meowtail",
    componentDirectory: "packages/meowtail/src",
  },
  gallery: { componentLabel: catalogStoryLabel },
  stories: [
    "packages/meowtail/stories/*.stories.tsx",
    "packages/meowtail/stories/review/*.stories.tsx",
  ],
  preview: "packages/meowtail/stories/preview.ts",
  tsconfig: "packages/meowtail/tsconfig.json",
});
