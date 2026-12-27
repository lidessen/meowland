import { readComponentProps } from "../catalog/props";
import { stageStyles } from "../stage/styles";
import { categorizeStories } from "../catalog/manifest";
import { mkdir, mkdtemp, readdir, readFile, rm, stat, writeFile } from "node:fs/promises";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import type {
  GalleryConfig,
  GalleryLink,
  GallerySettings,
  StoryConfig,
  StoryEntry,
} from "../types";
import { discoverStories, sourcePath, type DiscoveredStory, type TemporaryStory } from "./discover";
import { defineMeowtailTheme } from "meowtail/theme";
import { themeAttributes } from "meowcss";
import { removeLegacyIsFallbacks } from "meowcss/bundle";
import { canvasStyles } from "../web/canvas.styles";
import { chromeThemeStyles, galleryStyles } from "../web/gallery.styles";

const sourceDirectory = resolve(import.meta.dir, "..");
const moduleExtension = import.meta.url.endsWith(".ts") ? ".ts" : ".js";
const jsxEntry = fileURLToPath(import.meta.resolve("meowjsx"));

export interface BuildStoriesOptions {
  /** Parsed reference metadata for the gallery. */
  catalog?: Pick<import("../catalog/manifest").CatalogManifest, "stories"> &
    Partial<
      Pick<import("../catalog/manifest").CatalogManifest, "blocks" | "sources" | "componentFiles">
    >;
  capture?: boolean;
  watch?: boolean;
  skipCheck?: boolean;
  storyId?: string;
  sourceAliases?: ReadonlyMap<string, string>;
}

/** Matches scripts/typecheck.ts: native `bun check --no-script` landed in Bun 1.5.0. */
export function supportsNativeCheck(version: string = Bun.version): boolean {
  const [major = 0, minor = 0] = version.split(".").map(Number);
  return major > 1 || (major === 1 && minor >= 5);
}

/** Builds the project typecheck command for the current (or provided) Bun version. */
export function resolveTypecheckCommand(
  tsconfig: string,
  options: { bunVersion?: string; execPath?: string; tscPath?: string } = {},
): string[] {
  const execPath = options.execPath ?? process.execPath;
  if (supportsNativeCheck(options.bunVersion)) {
    return [execPath, "check", "--no-script", "-p", tsconfig, "--pretty", "false"];
  }
  const tsc =
    options.tscPath ??
    join(dirname(fileURLToPath(import.meta.resolve("typescript/package.json"))), "bin/tsc");
  return [execPath, tsc, "--project", tsconfig, "--pretty", "false"];
}

function exportImportTarget(target: unknown): string | undefined {
  if (typeof target === "string") return target;
  if (target && typeof target === "object") {
    const entry = (target as Record<string, unknown>).import;
    if (typeof entry === "string") return entry;
    if (entry && typeof entry === "object") {
      const nested = (entry as Record<string, unknown>).default;
      if (typeof nested === "string") return nested;
    }
  }
  return undefined;
}

async function existingSourceFile(base: string): Promise<string | undefined> {
  for (const ext of [".ts", ".tsx", ".mts", ".cts"]) {
    const candidate = `${base}${ext}`;
    if (
      await stat(candidate).then(
        (info) => info.isFile(),
        () => false,
      )
    ) {
      return candidate;
    }
  }
  return undefined;
}

/**
 * Maps workspace package export specifiers (`packages/<pkg>/package.json`) pointing at
 * `./dist/<rel>.js` directly to their source files (`<pkg>/<rel>.ts{,x}`) for watch builds.
 */
export async function resolveWorkspaceSourceAliases(root: string): Promise<Map<string, string>> {
  const aliases = new Map<string, string>();
  const packagesDir = join(resolve(root), "packages");
  let entries;
  try {
    entries = await readdir(packagesDir, { withFileTypes: true });
  } catch {
    return aliases;
  }
  for (const entry of entries) {
    if (!entry.isDirectory()) continue;
    const pkgDir = join(packagesDir, entry.name);
    let pkg: { name?: unknown; exports?: unknown };
    try {
      pkg = JSON.parse(await readFile(join(pkgDir, "package.json"), "utf8")) as {
        name?: unknown;
        exports?: unknown;
      };
    } catch {
      continue;
    }
    if (typeof pkg.name !== "string" || !pkg.exports || typeof pkg.exports !== "object") continue;
    for (const [subpath, target] of Object.entries(pkg.exports as Record<string, unknown>)) {
      const importTarget = exportImportTarget(target);
      if (!importTarget || !importTarget.startsWith("./dist/") || !importTarget.endsWith(".js")) {
        continue;
      }
      const sourceBase = join(pkgDir, importTarget.slice("./dist/".length, -".js".length));
      const sourceFile = await existingSourceFile(sourceBase);
      if (!sourceFile) continue;
      const specifier = subpath === "." ? pkg.name : `${pkg.name}${subpath.slice(1)}`;
      aliases.set(specifier, sourceFile);
    }
  }
  return aliases;
}

/** Resolves bare workspace specifiers to their source entrypoints during watch builds. */
export function createWorkspaceSourcePlugin(aliases: ReadonlyMap<string, string>): Bun.BunPlugin {
  return {
    name: "meowbook-workspace-source",
    setup(build) {
      build.onResolve({ filter: /^[^./]/ }, (args) => {
        const target = aliases.get(args.path);
        return target ? { path: target } : undefined;
      });
    },
  };
}

/**
 * Reloads standalone canvas windows on watch rebuilds. Inside the gallery iframe, the gallery
 * shell owns the single EventSource connection and swaps only the iframe.
 */
const canvasWatchScript = `(() => {
  if (parent !== window || typeof EventSource === "undefined") return;
  const source = new EventSource("./__meowbook/events");
  source.addEventListener("reload", () => location.reload());
})();`;
/**
 * Runs before the canvas paints: the scheme comes from the `scheme` parameter, or else from the
 * same-origin page that embeds the canvas, so the frame starts in the host's scheme instead of
 * white until the story's bundle and theme load.
 */
const canvasSchemeScript = `(() => {
  let scheme = new URLSearchParams(location.search).get("scheme");
  if (!scheme && parent !== window)
    try { scheme = parent.document.documentElement.getAttribute("data-meowcss-color-scheme"); } catch {}
  if (scheme !== "light" && scheme !== "dark") scheme = "auto";
  document.documentElement.setAttribute("data-meowcss-color-scheme", scheme);
})();`;

export interface PreparedStories {
  stories: DiscoveredStory[];
  modules: Map<string, { file: string; exportName: string }>;
  directory: string;
  cleanup(): Promise<void>;
}

function literal(value: unknown): string {
  if (Array.isArray(value)) return `[${value.map(literal).join(",")}]`;
  if (value !== null && typeof value === "object")
    return `{${Object.entries(value)
      .map(([key, item]) => `[${JSON.stringify(key)}]:${literal(item)}`)
      .join(",")}}`;
  const encoded = JSON.stringify(value);
  if (encoded === undefined) throw new Error("Generated props must be JSON values");
  return encoded;
}

export async function prepareStories(
  config: StoryConfig,
  temporary?: TemporaryStory,
  options: { storyId?: string; jsxEntry?: string } = {},
): Promise<PreparedStories> {
  const discovered = await discoverStories(config, temporary);
  const stories = options.storyId
    ? discovered.filter((story) => story.id === options.storyId)
    : discovered;
  if (options.storyId && !stories.length)
    throw new Error(
      `No stories matched ${options.storyId}. Available stories: ${discovered.map((story) => story.id).join(", ") || "(none)"}`,
    );
  const resolvedJsxEntry = options.jsxEntry ?? jsxEntry;
  // Keep generated sources within the consumer root so TS/Bun resolve its dependencies.
  const directory = await mkdtemp(join(resolve(config.root), ".meowbook-"));
  const modules = new Map<string, { file: string; exportName: string }>();
  const cleanup = () => rm(directory, { recursive: true, force: true });
  try {
    for (const [index, story] of stories.entries()) {
      if (!story.generated) {
        modules.set(story.id, { file: story.file, exportName: story.exportName });
        continue;
      }
      const file = join(directory, `generated-${index}.story.tsx`);
      await writeFile(
        file,
        [
          `import { h } from ${JSON.stringify(resolvedJsxEntry)};`,
          `import { defineStory } from ${JSON.stringify(join(sourceDirectory, `index${moduleExtension}`))};`,
          `import { ${story.generated.component} as Target } from ${JSON.stringify(story.file)};`,
          ...(story.generated.props
            ? [
                `const props = ${literal(story.generated.props)} satisfies Parameters<typeof Target>[0];`,
              ]
            : []),
          `export const Generated = defineStory({ id: ${JSON.stringify(story.id)}, title: ${JSON.stringify(story.title)}, ${story.generated.mocks ? `mocks: ${literal(story.generated.mocks)}, ` : ""}render: () => ${story.generated.props ? "<Target {...props} />" : "<Target />"} });`,
        ].join("\n"),
      );
      modules.set(story.id, { file, exportName: "Generated" });
    }
    return { stories, modules, directory, cleanup };
  } catch (error) {
    await cleanup();
    throw error;
  }
}

export async function checkPrepared(config: StoryConfig, prepared: PreparedStories): Promise<void> {
  if (!prepared.modules.size)
    throw new Error(
      `No stories found. Add a *.stories.tsx file under ${config.stories.join(", ")} or pass --component <file> --export <name>.`,
    );
  const project = await sourcePath(config.root, config.tsconfig);
  const tsconfig = join(prepared.directory, "tsconfig.json");
  const tsc = join(
    dirname(fileURLToPath(import.meta.resolve("typescript/package.json"))),
    "bin/tsc",
  );
  // Let the installed compiler resolve extends, includes and explicit files. In particular,
  // consumer ambient declarations must survive adding generated story roots.
  const show = Bun.spawn(
    [process.execPath, tsc, "--project", project, "--showConfig", "--pretty", "false"],
    {
      cwd: config.root,
      stdout: "pipe",
      stderr: "pipe",
    },
  );
  const [resolvedText, resolvedErrors, resolvedCode] = await Promise.all([
    new Response(show.stdout).text(),
    new Response(show.stderr).text(),
    show.exited,
  ]);
  if (resolvedCode !== 0) throw new Error(`${resolvedText}${resolvedErrors}`.trim());
  const resolvedConfig = JSON.parse(resolvedText) as { files?: string[] };
  const existingFiles = (resolvedConfig.files ?? []).map((file) => resolve(dirname(project), file));
  await writeFile(
    tsconfig,
    JSON.stringify({
      extends: project,
      // Generated stories import the component by its real file name, extension included.
      compilerOptions: {
        noEmit: true,
        incremental: false,
        composite: false,
        allowImportingTsExtensions: true,
      },
      files: [...prepared.modules.values()]
        .map((module) => module.file)
        .concat(
          ...(config.preview ? [await sourcePath(config.root, config.preview)] : []),
          ...existingFiles,
        ),
    }),
  );
  const command = resolveTypecheckCommand(tsconfig, { tscPath: tsc });
  const child = Bun.spawn(command, {
    cwd: config.root,
    stdout: "pipe",
    stderr: "pipe",
  });
  const [stdout, stderr, code] = await Promise.all([
    new Response(child.stdout).text(),
    new Response(child.stderr).text(),
    child.exited,
  ]);
  if (code === 0) return;
  let diagnostic = `${stdout}${stderr}`.trim();
  for (const story of prepared.stories) {
    const generated = prepared.modules.get(story.id);
    if (!story.generated || !generated) continue;
    const base = generated.file.slice(prepared.directory.length + 1);
    if (diagnostic.includes(base))
      diagnostic += `\nStory ${story.id}: ${story.file}:${story.line} (generated: ${generated.file})`;
  }
  throw new Error(diagnostic || `TypeScript check failed with exit code ${code}`);
}

export async function checkStories(
  config: StoryConfig,
  temporary?: TemporaryStory,
): Promise<StoryEntry[]> {
  const prepared = await prepareStories(config, temporary);
  try {
    await checkPrepared(config, prepared);
    return manifest(prepared.stories);
  } finally {
    await prepared.cleanup();
  }
}

function manifest(stories: readonly DiscoveredStory[]): StoryEntry[] {
  return stories.map(({ generated: _generated, ...entry }) => entry);
}

/**
 * The browser half of the gallery config: data only, with each story's docs link and component
 * name resolved.
 */
function gallerySettings(
  { docsLink, componentLabel, ...settings }: GalleryConfig,
  entries: readonly StoryEntry[],
): GallerySettings {
  const result: GallerySettings = { ...settings };
  if (docsLink) {
    const docsLinks: Record<string, GalleryLink> = {};
    for (const entry of entries) {
      const link = docsLink(entry);
      if (link) docsLinks[entry.id] = { label: link.label, href: link.href };
    }
    result.docsLinks = docsLinks;
  }
  if (componentLabel) {
    // One catalog row holds a component's stories, so they must agree on its name.
    const componentLabels: Record<string, string> = {};
    const byRow = new Map<string, string | undefined>();
    for (const entry of entries) {
      const label = componentLabel(entry);
      if (entry.component !== undefined) {
        const row = JSON.stringify([entry.group, entry.component]);
        if (byRow.has(row) && byRow.get(row) !== label)
          throw new Error(
            `componentLabel gives ${entry.component} in ${entry.group ?? "no group"} two names: ${JSON.stringify(byRow.get(row))} and ${JSON.stringify(label)}`,
          );
        byRow.set(row, label);
      }
      if (label) componentLabels[entry.id] = label;
    }
    result.componentLabels = componentLabels;
  }
  return result;
}

export async function buildStories(
  config: StoryConfig,
  outdir: string,
  temporary?: TemporaryStory,
  options: BuildStoriesOptions = {},
): Promise<StoryEntry[]> {
  const watch = Boolean(options.watch);
  const skipCheck = options.skipCheck ?? watch;
  const sourceAliases = watch
    ? (options.sourceAliases ?? (await resolveWorkspaceSourceAliases(config.root)))
    : undefined;
  const prepared = await prepareStories(config, temporary, {
    storyId: options.storyId,
    jsxEntry: sourceAliases?.get("meowjsx"),
  });
  try {
    if (!skipCheck) await checkPrepared(config, prepared);
    const parsed =
      options.catalog?.stories ??
      (config.taxonomy ? categorizeStories(manifest(prepared.stories), config.taxonomy) : []);
    const catalogStories = new Map(parsed.map((story) => [story.id, story]));
    const entries = manifest(prepared.stories).map((entry) => ({
      ...entry,
      ...catalogStories.get(entry.id),
      file: entry.file,
    }));
    const loaders = [...prepared.modules]
      .map(
        ([id, module]) =>
          `${JSON.stringify(id)}: () => import(${JSON.stringify(module.file)}).then(module => module[${JSON.stringify(module.exportName)}])`,
      )
      .join(",\n");
    // Without a preview the canvas imports the built-in one by package specifier; a dynamic
    // import keeps its component set out of bundles that bring their own preview.
    const environment = config.preview
      ? `import(${JSON.stringify(await sourcePath(config.root, config.preview))})`
      : `import("meowbook/web/default-preview")`;
    await writeFile(join(prepared.directory, "canvas.css"), canvasStyles.text);
    // The gallery chrome renders only core components, so it needs no style family.
    const chromeTheme = defineMeowtailTheme();
    await writeFile(
      join(prepared.directory, "gallery.css"),
      [chromeTheme.cssText, chromeThemeStyles, galleryStyles.text, stageStyles.text].join("\n"),
    );
    await writeFile(
      join(prepared.directory, "canvas-entry.ts"),
      [
        `import { bootCanvas } from ${JSON.stringify(join(sourceDirectory, `web/index${moduleExtension}`))};`,
        `const loaders = {${loaders}};`,
        `void bootCanvas({ capture: ${Boolean(options.capture)}, manifest: ${JSON.stringify(entries)}, loadStory(id) { const load = loaders[id]; if (!load) throw new Error("Unknown story: " + id); return load(); }, loadEnvironment: () => ${environment}.then(module => module.default) });`,
      ].join("\n"),
    );
    await writeFile(
      join(prepared.directory, "canvas.html"),
      `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Meowbook canvas</title><link rel="icon" href="data:,"><style>:where(html){color-scheme:light dark;background:transparent}</style>${options.capture ? "" : `<script>${canvasSchemeScript}</script>`}${watch ? `<script>${canvasWatchScript}</script>` : ""}<link rel="stylesheet" href="./canvas.css"></head><body><div id="story-state" data-status="loading" role="status">Loading the scenario…</div><main id="story-root"></main><script type="module" src="./canvas-entry.ts"></script></body></html>`,
    );
    const galleryFile = join(sourceDirectory, "web/index.html");
    const gallery = (await readFile(galleryFile, "utf8")).replace(
      /(src|href)="(\.[^"]+)"/g,
      (_match, key: string, path: string) =>
        `${key}="${relative(prepared.directory, resolve(dirname(galleryFile), path.replace(/\.ts$/, moduleExtension)))}"`,
    );
    const attributes = Object.entries(themeAttributes(chromeTheme))
      .map(([key, value]) => `${key}="${value}"`)
      .join(" ");
    const watchAttribute = watch ? ' data-meowbook-watch="true"' : "";
    await writeFile(
      join(prepared.directory, "index.html"),
      gallery
        .replace("<html ", `<html ${attributes}${watchAttribute} `)
        .replace("</head>", '<link rel="stylesheet" href="./gallery.css"></head>'),
    );
    await mkdir(resolve(outdir), { recursive: true });
    const plugins =
      sourceAliases && sourceAliases.size > 0 ? [createWorkspaceSourcePlugin(sourceAliases)] : [];
    const minify = watch
      ? false
      : options.capture
        ? { whitespace: true, syntax: true, identifiers: false, keepNames: true }
        : true;
    // The gallery and the canvas build apart. One build with `splitting` would share a chunk
    // between them, and the canvas entry calls `bootCanvas` at its top level: the gallery would
    // import that chunk and boot a second, bare copy of the current story above its own shell.
    for (const entry of ["index.html", "canvas.html"]) {
      const result = await Bun.build({
        entrypoints: [join(prepared.directory, entry)],
        root: prepared.directory,
        outdir: resolve(outdir),
        target: "browser",
        splitting: true,
        minify,
        plugins,
      });
      if (!result.success) throw new Error(result.logs.map(String).join("\n"));
      // Bun writes legacy :-webkit-any()/:-moz-any() copies of every :is() rule; Safari misreads them.
      for (const output of result.outputs)
        if (output.path.endsWith(".css"))
          await writeFile(
            output.path,
            removeLegacyIsFallbacks(await readFile(output.path, "utf8")),
          );
    }
    // The published manifest names each story file from the config root, so a deployed gallery
    // does not carry the build machine's directories.
    const componentFiles = new Map(Object.entries(options.catalog?.componentFiles ?? {}));
    if (!options.catalog?.componentFiles && config.taxonomy?.componentDirectory)
      await readComponentProps(
        resolve(config.root, config.taxonomy.componentDirectory),
        componentFiles,
      );
    const sourceReads = new Map<string, Promise<string>>();
    const read = (file: string) => {
      let pending = sourceReads.get(file);
      if (!pending) {
        pending = readFile(file, "utf8");
        sourceReads.set(file, pending);
      }
      return pending;
    };
    const published = await Promise.all(
      entries.map(async (entry) => {
        const path = relative(config.root, entry.file).split(sep).join("/");
        const block = options.catalog?.blocks?.find((block) => block.story.id === entry.id);
        const definition = config.taxonomy?.blocks?.find(
          (item) => entry.id === `block-${item.name}`,
        );
        const blockFiles =
          block?.files ??
          (config.taxonomy?.blockDirectory && definition?.files
            ? await Promise.all(
                definition.files.map(async (path, index) => ({
                  path,
                  shared: index > 0,
                  source: await read(
                    await sourcePath(resolve(config.root, config.taxonomy!.blockDirectory!), path),
                  ),
                })),
              )
            : []);
        const component = componentFiles.get(entry.component ?? "");
        const files = [
          ...blockFiles,
          ...(component
            ? [
                {
                  path: relative(config.root, resolve(config.root, component)).split(sep).join("/"),
                  source: await read(resolve(config.root, component)),
                },
              ]
            : []),
          { path, source: await read(entry.file) },
        ];
        return { ...entry, file: path, files };
      }),
    );
    await writeFile(join(resolve(outdir), "manifest.json"), JSON.stringify(published, null, 2));
    if (config.gallery)
      await writeFile(
        join(resolve(outdir), "gallery.json"),
        JSON.stringify(gallerySettings(config.gallery, entries), null, 2),
      );
    return entries;
  } finally {
    await prepared.cleanup();
  }
}
