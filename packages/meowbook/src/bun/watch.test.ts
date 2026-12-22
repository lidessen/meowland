import { describe, expect, test } from "bun:test";
import { mkdtemp, mkdir, readFile, readdir, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import type { StoryConfig } from "../types";
import {
  buildStories,
  createWorkspaceSourcePlugin,
  resolveTypecheckCommand,
  resolveWorkspaceSourceAliases,
  supportsNativeCheck,
} from "./build";
import {
  resolveWatchDirectories,
  serveStories,
  shouldIgnoreWatchEvent,
  type ServeRebuildEvent,
} from "./server";
import { captureStories } from "./capture";

const workspaceRoot = resolve(import.meta.dir, "../../../..");

async function withTempDir(run: (dir: string) => Promise<void>) {
  const dir = await mkdtemp(join(tmpdir(), "meowbook-watch-"));
  try {
    await run(dir);
  } finally {
    await rm(dir, { recursive: true, force: true });
  }
}

async function withWorkspaceFixture(run: (config: StoryConfig, root: string) => Promise<void>) {
  const root = await mkdtemp(join(workspaceRoot, ".meowbook-watch-test-"));
  const config: StoryConfig = {
    root,
    stories: ["stories/*.stories.tsx"],
    preview: "stories/preview.ts",
    tsconfig: "tsconfig.json",
  };
  try {
    await mkdir(join(root, "stories"), { recursive: true });
    await writeFile(
      join(root, "tsconfig.json"),
      JSON.stringify({
        extends: join(workspaceRoot, "tsconfig.json"),
        include: ["stories/*.tsx", "stories/*.ts"],
      }),
    );
    await writeFile(
      join(root, "stories/preview.ts"),
      'import { createRuntime } from "meowjsx"; export default () => createRuntime();',
    );
    await run(config, root);
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

async function readSSEEvents(
  reader: ReadableStreamDefaultReader<Uint8Array>,
  count: number,
  timeoutMs = 5000,
): Promise<{ event: string; data: unknown }[]> {
  const decoder = new TextDecoder();
  const events: { event: string; data: unknown }[] = [];
  let buffer = "";
  const deadline = Date.now() + timeoutMs;
  while (events.length < count) {
    const remaining = deadline - Date.now();
    if (remaining <= 0) throw new Error(`Timed out waiting for ${count} SSE events`);
    const chunk = await Promise.race([
      reader.read(),
      new Promise<never>((_, reject) =>
        setTimeout(() => reject(new Error("SSE read timed out")), remaining),
      ),
    ]);
    if (chunk.done) break;
    buffer += decoder.decode(chunk.value, { stream: true });
    const frames = buffer.split("\n\n");
    buffer = frames.pop() ?? "";
    for (const frame of frames) {
      let event = "message";
      let rawData = "";
      for (const line of frame.split("\n")) {
        if (line.startsWith("event:")) event = line.slice("event:".length).trim();
        else if (line.startsWith("data:")) rawData += line.slice("data:".length).trim();
      }
      if (rawData) events.push({ event, data: JSON.parse(rawData) });
    }
  }
  return events;
}

describe("checkPrepared native bun check selection", () => {
  test("selects bun check --no-script on Bun >= 1.5.0 and falls back to tsc below 1.5.0", () => {
    for (const version of ["1.5.0", "1.5.3", "1.6.0", "2.0.0"]) {
      expect(supportsNativeCheck(version)).toBe(true);
      expect(
        resolveTypecheckCommand("/tmp/tsconfig.json", {
          bunVersion: version,
          execPath: "/bin/bun",
          tscPath: "/node_modules/typescript/bin/tsc",
        }),
      ).toEqual([
        "/bin/bun",
        "check",
        "--no-script",
        "-p",
        "/tmp/tsconfig.json",
        "--pretty",
        "false",
      ]);
    }
    for (const version of ["1.4.9", "1.4.4", "1.0.0", "0.9.0"]) {
      expect(supportsNativeCheck(version)).toBe(false);
      expect(
        resolveTypecheckCommand("/tmp/tsconfig.json", {
          bunVersion: version,
          execPath: "/bin/bun",
          tscPath: "/node_modules/typescript/bin/tsc",
        }),
      ).toEqual([
        "/bin/bun",
        "/node_modules/typescript/bin/tsc",
        "--project",
        "/tmp/tsconfig.json",
        "--pretty",
        "false",
      ]);
    }
  });
});

describe("workspace source aliasing", () => {
  test("maps packages/*/package.json dist exports to source files including non-src subpaths", async () => {
    const aliases = await resolveWorkspaceSourceAliases(workspaceRoot);
    expect(aliases.get("meowjsx")).toBe(join(workspaceRoot, "packages/meowjsx/src/index.ts"));
    expect(aliases.get("meowjsx/web")).toBe(join(workspaceRoot, "packages/meowjsx/web/index.ts"));
    expect(aliases.get("meowcss")).toBe(join(workspaceRoot, "packages/meowcss/src/index.ts"));
    expect(aliases.get("meowtail")).toBe(join(workspaceRoot, "packages/meowtail/src/index.ts"));
    expect(aliases.get("meowslides")).toBe(join(workspaceRoot, "packages/meowslides/src/index.ts"));
    // Non-dist asset exports remain untouched.
    expect(aliases.has("meowtail/components-manifest.json")).toBe(false);
  });

  test("returns an empty map when no packages directory exists", async () => {
    await withTempDir(async (dir) => {
      const aliases = await resolveWorkspaceSourceAliases(dir);
      expect(aliases.size).toBe(0);
    });
  });

  test("watch build resolves workspace imports directly from src instead of stale dist", async () => {
    await withTempDir(async (dir) => {
      const pkgDir = join(dir, "packages/demo");
      await mkdir(join(pkgDir, "src"), { recursive: true });
      await mkdir(join(pkgDir, "dist/src"), { recursive: true });
      await writeFile(
        join(pkgDir, "package.json"),
        JSON.stringify({
          name: "demo-pkg",
          exports: {
            ".": { import: "./dist/src/index.js" },
            "./asset.json": "./data/asset.json",
          },
        }),
      );
      await writeFile(join(pkgDir, "src/index.ts"), 'export const label = "FROM_SRC";');
      await writeFile(join(pkgDir, "dist/src/index.js"), 'export const label = "FROM_DIST";');
      const aliases = await resolveWorkspaceSourceAliases(dir);
      expect(aliases.get("demo-pkg")).toBe(join(pkgDir, "src/index.ts"));
      expect(aliases.has("demo-pkg/asset.json")).toBe(false);

      const entry = join(dir, "entry.ts");
      await writeFile(entry, 'import { label } from "demo-pkg"; console.log(label);');
      const outWatch = join(dir, "out-watch");
      const watchBuild = await Bun.build({
        entrypoints: [entry],
        outdir: outWatch,
        target: "browser",
        minify: false,
        plugins: [createWorkspaceSourcePlugin(aliases)],
      });
      expect(watchBuild.success).toBe(true);
      const bundled = await readFile(watchBuild.outputs[0]!.path, "utf8");
      expect(bundled).toContain("FROM_SRC");
      expect(bundled).not.toContain("FROM_DIST");
    });
  });
});

describe("watch directory selection and event filtering", () => {
  test("ignores generated temp dirs, dist, deps, git and editor swap files", () => {
    for (const name of [
      ".meowbook-abc123/generated-0.story.tsx",
      "packages/meowtail/dist/src/index.js",
      "node_modules/foo/index.js",
      ".git/index.lock",
      "Button.tsx.swp",
      "Button.tsx~",
      ".DS_Store",
      "draft.tmp",
    ]) {
      expect(shouldIgnoreWatchEvent(name)).toBe(true);
    }
    for (const name of [
      "packages/meowtail/src/components/button/button.tsx",
      "packages/meowtail/stories/button.stories.tsx",
      "packages/meowjsx/web/index.ts",
      null,
    ]) {
      expect(shouldIgnoreWatchEvent(name)).toBe(false);
    }
  });

  test("deduplicates nested directories and includes package src and web roots", async () => {
    const config: StoryConfig = {
      root: workspaceRoot,
      stories: [
        "packages/meowtail/stories/*.stories.tsx",
        "packages/meowtail/stories/review/*.stories.tsx",
      ],
      preview: "packages/meowtail/stories/preview.ts",
      tsconfig: "packages/meowtail/tsconfig.json",
    };
    const dirs = await resolveWatchDirectories(config);
    expect(dirs).toContain(join(workspaceRoot, "packages/meowtail/stories"));
    expect(dirs).not.toContain(join(workspaceRoot, "packages/meowtail/stories/review"));
    expect(dirs).toContain(join(workspaceRoot, "packages/meowtail/src"));
    expect(dirs).toContain(join(workspaceRoot, "packages/meowjsx/src"));
    expect(dirs).toContain(join(workspaceRoot, "packages/meowjsx/web"));
  });
});

describe("watch mode build and serve lifecycle", () => {
  test("watch build skips typecheck/minify and injects watch markers only in watch mode", async () =>
    withWorkspaceFixture(async (config, root) => {
      // Intentionally invalid TypeScript type (valid JS) to prove watch mode skips tsc/bun check.
      await writeFile(
        join(root, "stories/bad-type.stories.tsx"),
        `import { defineStory } from "meowbook";
const typedValue: string = 12345;
export const WatchStory = defineStory({
  id: "watch/story",
  title: "Watch Story",
  render: () => {
    const descriptiveLocalIdentifier = typedValue;
    return String(descriptiveLocalIdentifier);
  },
});`,
      );
      const watchOut = join(root, "out-watch");
      await buildStories(config, watchOut, undefined, { watch: true });
      const watchGallery = await readFile(join(watchOut, "index.html"), "utf8");
      const watchCanvas = await readFile(join(watchOut, "canvas.html"), "utf8");
      expect(watchGallery).toContain('data-meowbook-watch="true"');
      expect(watchCanvas).toContain("/__meowbook/events");
      const jsFiles = (await readdir(watchOut)).filter((name) => name.endsWith(".js"));
      const combined = (
        await Promise.all(jsFiles.map((name) => readFile(join(watchOut, name), "utf8")))
      ).join("\n");
      expect(combined).toContain("descriptiveLocalIdentifier");

      // Non-watch build must still fail typecheck and must not inject watch markers.
      await expect(buildStories(config, join(root, "out-prod"))).rejects.toThrow();
    }));

  test("serve --watch emits SSE reload events on source and manifest changes and recovers from build errors", async () =>
    withWorkspaceFixture(async (config, root) => {
      const storyFile = join(root, "stories/live.stories.tsx");
      const pkgDir = join(root, "packages/live-block");
      const srcFile = join(pkgDir, "src/index.ts");
      await mkdir(join(pkgDir, "src"), { recursive: true });
      await writeFile(
        join(pkgDir, "package.json"),
        JSON.stringify({ name: "live-block", exports: { ".": { import: "./dist/src/index.js" } } }),
      );
      await writeFile(srcFile, 'export const MARKER = "INITIAL_MARKER";');
      await writeFile(
        storyFile,
        `import { defineStory } from "meowbook";
import { MARKER } from "live-block";
export const Live = defineStory({
  id: "live/initial",
  title: "Live",
  render: () => MARKER,
});`,
      );

      const rebuilds: ServeRebuildEvent[] = [];
      const errors: unknown[] = [];
      const served = await serveStories(config, {
        port: 0,
        watch: true,
        debounceMs: 25,
        onRebuild: (event) => rebuilds.push(event),
        onBuildError: (error) => errors.push(error),
      });
      const sseController = new AbortController();
      try {
        const sse = await fetch(`${served.url}__meowbook/events`, {
          signal: sseController.signal,
        });
        expect(sse.status).toBe(200);
        expect(sse.headers.get("content-type")).toContain("text/event-stream");
        const reader = sse.body!.getReader();
        const [connected] = await readSSEEvents(reader, 1);
        expect(connected).toEqual({ event: "connected", data: { version: 0 } });

        // 1. Edit workspace package src -> reload with manifestChanged: false and fresh bundle.
        await writeFile(srcFile, 'export const MARKER = "UPDATED_SRC_MARKER";');
        const [reload1] = await readSSEEvents(reader, 1);
        expect(reload1).toEqual({
          event: "reload",
          data: { version: 1, manifestChanged: false },
        });
        const files1 = (await readdir(served.directory)).filter((name) => name.endsWith(".js"));
        const bundle1 = (
          await Promise.all(files1.map((name) => readFile(join(served.directory, name), "utf8")))
        ).join("\n");
        expect(bundle1).toContain("UPDATED_SRC_MARKER");
        expect(bundle1).not.toContain("INITIAL_MARKER");

        // 2. Introduce a syntax error -> emits build-error and preserves last good build.
        await writeFile(srcFile, "export const MARKER = (;");
        const [errorEvent] = await readSSEEvents(reader, 1);
        expect(errorEvent!.event).toBe("build-error");
        expect(errors.length).toBe(1);
        const stillServing = await fetch(`${served.url}manifest.json`);
        expect(stillServing.status).toBe(200);

        // 3. Recover with a valid edit and a new story -> emits reload with manifestChanged: true.
        await writeFile(srcFile, 'export const MARKER = "RECOVERED_MARKER";');
        await writeFile(
          join(root, "stories/added.stories.tsx"),
          `import { defineStory } from "meowbook";
export const Added = defineStory({ id: "live/added", title: "Added", render: () => "ok" });`,
        );
        const [reload2] = await readSSEEvents(reader, 1);
        expect(reload2).toEqual({
          event: "reload",
          data: { version: 2, manifestChanged: true },
        });
        expect(served.manifest.map((entry) => entry.id)).toEqual(["live/added", "live/initial"]);
        const manifestRes = await fetch(`${served.url}manifest.json`);
        const servedManifest = (await manifestRes.json()) as { id: string }[];
        expect(servedManifest.map((entry) => entry.id)).toEqual(["live/added", "live/initial"]);
        expect(rebuilds).toHaveLength(2);
      } finally {
        sseController.abort();
        await served.stop();
      }
    }));
});

describe("single-story targeted bundling", () => {
  test("buildStories with storyId bundles only the matched story and rejects unknown ids", async () =>
    withWorkspaceFixture(async (config, root) => {
      await writeFile(
        join(root, "stories/alpha.stories.tsx"),
        `import { defineStory } from "meowbook";
export const Alpha = defineStory({ id: "suite/alpha", title: "Alpha", render: () => "ALPHA_ONLY_MARKER" });`,
      );
      await writeFile(
        join(root, "stories/beta.stories.tsx"),
        `import { defineStory } from "meowbook";
export const Beta = defineStory({ id: "suite/beta", title: "Beta", render: () => "BETA_ONLY_MARKER" });`,
      );

      const singleOut = join(root, "out-single");
      const singleEntries = await buildStories(config, singleOut, undefined, {
        storyId: "suite/alpha",
        skipCheck: true,
      });
      expect(singleEntries.map((entry) => entry.id)).toEqual(["suite/alpha"]);
      const singleFiles = (await readdir(singleOut)).filter((name) => name.endsWith(".js"));
      const singleBundle = (
        await Promise.all(singleFiles.map((name) => readFile(join(singleOut, name), "utf8")))
      ).join("\n");
      expect(singleBundle).toContain("ALPHA_ONLY_MARKER");
      expect(singleBundle).not.toContain("BETA_ONLY_MARKER");

      const fullOut = join(root, "out-full");
      const fullEntries = await buildStories(config, fullOut, undefined, { skipCheck: true });
      expect(fullEntries.map((entry) => entry.id)).toEqual(["suite/alpha", "suite/beta"]);
      const fullFiles = (await readdir(fullOut)).filter((name) => name.endsWith(".js"));
      const fullBundle = (
        await Promise.all(fullFiles.map((name) => readFile(join(fullOut, name), "utf8")))
      ).join("\n");
      expect(fullBundle).toContain("ALPHA_ONLY_MARKER");
      expect(fullBundle).toContain("BETA_ONLY_MARKER");

      await expect(
        buildStories(config, join(root, "out-missing"), undefined, {
          storyId: "suite/unknown",
          skipCheck: true,
        }),
      ).rejects.toThrow("No stories matched suite/unknown");

      await expect(captureStories(config, { story: "suite/unknown" })).rejects.toThrow(
        "No stories matched suite/unknown",
      );
    }));
});
