import { defineConfig } from "meowbook";
import showcaseConfig from "../showcase/meowbook.config";

/**
 * The component gallery behind the documentation site.
 * Reuses the shared showcase base config and excludes review boards under `stories/review/`.
 */
export default defineConfig({
  ...showcaseConfig,
  stories: ["packages/meowtail/stories/*.stories.tsx"],
});
