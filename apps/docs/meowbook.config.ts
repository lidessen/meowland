import { resolve } from "node:path";
import { defineConfig } from "meowbook";
import { readFamilies, catalogStoryLabel } from "meowbook/catalog";
import { blockCategories, blocks } from "../../packages/meowtail/blocks/catalog";

const root = resolve(import.meta.dir, "../..");

/**
 * The component gallery behind the documentation site.
 * The stories and their environment are the ones the library owns; this app only
 * points at them and never copies a scenario. Review boards under `stories/review/`
 * are for the gallery and the tests, not the reference, so the glob leaves them out.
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
  stories: ["packages/meowtail/stories/*.stories.tsx"],
  preview: "packages/meowtail/stories/preview.ts",
  tsconfig: "packages/meowtail/tsconfig.json",
});
