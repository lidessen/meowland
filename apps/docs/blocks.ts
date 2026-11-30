import { readFile } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import type { StoryEntry } from "meowbook";
import { validateRegistry, type RegistryItem, type RegistryManifest } from "../../scripts/registry";

export interface BlockFile {
  /** The destination created when the block is installed. */
  path: string;
  source: string;
  /** The registry item that owns this file. */
  item: string;
}

export interface BlockEntry {
  name: string;
  path: string;
  title: string;
  description: string;
  categories: string[];
  story: StoryEntry;
  host: string;
  files: BlockFile[];
  dependencies: string[];
  registryDependencies: string[];
}

/**
 * A block joins the public catalog when its registry item has a real preview. The story may
 * include its surrounding shell, so the page can demonstrate how the block fits in a product.
 */
export const BLOCK_PREVIEWS = {
  "console-shell": {
    story: "console-block-tasks",
    host: "Supply navigation, the active destination, page content, and navigation actions.",
  },
  "task-workbench": {
    story: "console-block-tasks",
    host: "Supply grouped records, selection and search state, detail content, and back navigation.",
  },
  "run-detail": {
    story: "console-block-run",
    host: "Supply run statistics, progress, steps, and the selected step's output.",
  },
  "resource-list": {
    story: "console-block-cells",
    host: "Supply resource records, their limits and states, and the actions available for each.",
  },
  "task-composer": {
    story: "console-block-composer",
    host: "Supply the draft, context references, execution choices, and submission handling.",
  },
  "coordination-board": {
    story: "console-block-board",
    host: "Supply goals, findings, active runs, queue entries, and the corresponding actions.",
  },
  "goal-tracker": {
    story: "console-block-goals",
    host: "Supply goals, milestones, status choices, and actions for opening a goal.",
  },
  "definition-catalog": {
    story: "console-block-definitions",
    host: "Supply definitions, load problems, selected details, and the host's navigation actions.",
  },
  "system-status": {
    story: "console-block-system",
    host: "Supply system figures, waiting work, recent runs, component instances, and actions.",
  },
  "form-card": {
    story: "console-block-form",
    host: "Supply fields and their values, submission handling, and optional cancel behavior.",
  },
  "agent-chat": {
    story: "console-block-chat",
    host: "Supply conversation turns, agent activity, optional context, and message submission.",
  },
} as const;

type ReadSource = (path: string) => Promise<string>;

/**
 * Resolve each catalog entry from the same dependency graph used by the registry installer.
 * Missing items, files, or stories fail the build so a page cannot promise a different artifact.
 */
export async function buildBlockCatalog(
  registry: RegistryManifest,
  stories: readonly StoryEntry[],
  readSource: ReadSource,
): Promise<BlockEntry[]> {
  const items = new Map(registry.items.map((item) => [item.name, item]));
  const storiesById = new Map(stories.map((story) => [story.id, story]));
  const entries: BlockEntry[] = [];

  for (const [name, preview] of Object.entries(BLOCK_PREVIEWS)) {
    const item = items.get(name);
    if (!item || item.type !== "registry:block") {
      throw new Error(`Block preview "${name}" has no registry block.`);
    }
    const story = storiesById.get(preview.story);
    if (!story) throw new Error(`Block "${name}" has no story "${preview.story}".`);

    const resolved: RegistryItem[] = [];
    const visiting = new Set<string>();
    const visited = new Set<string>();
    const visit = (dependencyName: string) => {
      if (visited.has(dependencyName)) return;
      if (visiting.has(dependencyName)) {
        throw new Error(`Circular registry dependency at "${dependencyName}".`);
      }
      const dependency = items.get(dependencyName);
      if (!dependency) throw new Error(`Unknown registry dependency "${dependencyName}".`);
      visiting.add(dependencyName);
      for (const child of dependency.registryDependencies ?? []) visit(child);
      visiting.delete(dependencyName);
      visited.add(dependencyName);
      resolved.push(dependency);
    };
    visit(name);

    const files: BlockFile[] = [];
    const targets = new Set<string>();
    for (const sourceItem of resolved) {
      for (const file of sourceItem.files) {
        const path = file.target ?? file.path;
        if (targets.has(path)) throw new Error(`Duplicate block file target "${path}".`);
        targets.add(path);
        files.push({ path, source: await readSource(file.path), item: sourceItem.name });
      }
    }

    entries.push({
      name,
      path: `blocks/${name}`,
      title: item.title ?? name,
      description: item.description ?? "",
      categories: item.categories ?? [],
      story,
      host: preview.host,
      files,
      dependencies: [...new Set(resolved.flatMap((entry) => entry.dependencies ?? []))],
      registryDependencies: resolved
        .filter((entry) => entry.name !== name)
        .map((entry) => entry.name),
    });
  }
  return entries;
}

/** Read the source that the local registry installation command copies into an app. */
export async function readBlockCatalog(root: string, stories: readonly StoryEntry[]) {
  const registryPath = resolve(root, "packages/meowtail/registry/registry.json");
  const registry = await validateRegistry(registryPath);
  const directory = dirname(registryPath);
  return buildBlockCatalog(registry, stories, (path) => readFile(resolve(directory, path), "utf8"));
}
