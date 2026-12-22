import { watch, type FSWatcher } from "node:fs";
import { mkdtemp, rm, stat } from "node:fs/promises";
import { tmpdir } from "node:os";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import type { StoryConfig, StoryEntry } from "../types";
import type { TemporaryStory } from "./discover";
import { buildStories, resolveWorkspaceSourceAliases } from "./build";

/**
 * Built chunks, styles and fonts carry a content hash in their names, so a browser may keep them
 * for good. Pages and the manifest are not hashed and stay uncached, so a rebuild always shows.
 */
const HASHED_ASSET = /-[a-z0-9]{8}\.[a-z0-9]+$/;
const SSE_PATH = "/__meowbook/events";
const encoder = new TextEncoder();

export interface ServeRebuildEvent {
  version: number;
  manifestChanged: boolean;
  manifest: StoryEntry[];
  durationMs: number;
}

export interface ServeStoriesOptions {
  port?: number;
  temporary?: TemporaryStory;
  capture?: boolean;
  watch?: boolean;
  storyId?: string;
  debounceMs?: number;
  onRebuild?(event: ServeRebuildEvent): void;
  onBuildError?(error: unknown): void;
}

function globBaseDir(root: string, pattern: string): string {
  const parts = pattern.split("/");
  const staticParts: string[] = [];
  for (const part of parts) {
    if (/[*?[\]{}]/.test(part)) break;
    staticParts.push(part);
  }
  return staticParts.length ? resolve(root, staticParts.join("/")) : resolve(root);
}

function isSubpathOrSame(parent: string, child: string): boolean {
  const rel = relative(parent, child);
  return rel === "" || (!rel.startsWith("..") && !isAbsolute(rel));
}

function deduplicateDirs(dirs: Iterable<string>): string[] {
  const sorted = [...new Set([...dirs].map((dir) => resolve(dir)))].sort(
    (a, b) => a.length - b.length,
  );
  const result: string[] = [];
  for (const dir of sorted) {
    if (!result.some((existing) => isSubpathOrSame(existing, dir))) result.push(dir);
  }
  return result;
}

/** Returns true for generated temp directories, VCS/deps folders and editor swap files. */
export function shouldIgnoreWatchEvent(filename: string | null | undefined): boolean {
  if (!filename) return false;
  const segments = filename.split(/[/\\]/);
  for (const segment of segments) {
    if (
      segment === ".git" ||
      segment === "node_modules" ||
      segment === "dist" ||
      segment.startsWith(".meowbook-")
    ) {
      return true;
    }
  }
  const base = segments[segments.length - 1] ?? "";
  if (
    base === ".DS_Store" ||
    base === "4913" ||
    base.endsWith("~") ||
    base.endsWith(".swp") ||
    base.endsWith(".swo") ||
    base.endsWith(".swx") ||
    base.endsWith(".tmp")
  ) {
    return true;
  }
  return false;
}

/** Collects existing, deduplicated directories whose changes should trigger a watch rebuild. */
export async function resolveWatchDirectories(
  config: StoryConfig,
  temporary?: TemporaryStory,
  sourceAliases?: ReadonlyMap<string, string>,
): Promise<string[]> {
  const root = resolve(config.root);
  const candidates = new Set<string>();
  for (const pattern of config.stories) candidates.add(globBaseDir(root, pattern));
  if (config.preview) candidates.add(dirname(resolve(root, config.preview)));
  if (temporary) {
    candidates.add(dirname(resolve(root, temporary.component)));
    if (temporary.propsFile) candidates.add(dirname(resolve(root, temporary.propsFile)));
    if (temporary.mocksFile) candidates.add(dirname(resolve(root, temporary.mocksFile)));
  }
  const aliases = sourceAliases ?? (await resolveWorkspaceSourceAliases(root));
  for (const target of aliases.values()) {
    const rel = relative(root, target);
    const parts = rel.split(sep);
    // For `<root>/packages/<pkg>/<topDir>/...`, watch the whole `<topDir>` (e.g. `src` or `web`).
    if (parts[0] === "packages" && parts.length >= 3) {
      candidates.add(join(root, parts[0], parts[1]!, parts[2]!));
    } else {
      candidates.add(dirname(target));
    }
  }
  const existing: string[] = [];
  for (const dir of deduplicateDirs(candidates)) {
    const isDir = await stat(dir).then(
      (info) => info.isDirectory(),
      () => false,
    );
    if (isDir) existing.push(dir);
  }
  return existing;
}

function manifestSignature(entries: readonly StoryEntry[]): string {
  return JSON.stringify(entries.map(({ line: _line, ...entry }) => entry));
}

function formatSSE(event: string, data: unknown): Uint8Array {
  return encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
}

export async function serveStories(config: StoryConfig, options: ServeStoriesOptions = {}) {
  const watchMode = Boolean(options.watch);
  const debounceMs = options.debounceMs ?? 80;
  let activeDirectory = await mkdtemp(join(tmpdir(), "meowbook-serve-"));
  let previousDirectory: string | undefined;
  const buildOptions = {
    capture: options.capture,
    watch: watchMode,
    storyId: options.storyId,
  };
  try {
    let sourceAliases = watchMode ? await resolveWorkspaceSourceAliases(config.root) : undefined;
    let currentManifest = await buildStories(config, activeDirectory, options.temporary, {
      ...buildOptions,
      sourceAliases,
    });
    let currentSignature = manifestSignature(currentManifest);
    let buildVersion = 0;
    let lastError: string | undefined;
    let stopped = false;
    let rebuilding = false;
    let pendingRebuild = false;
    let activeRebuild: Promise<void> | undefined;
    let debounceTimer: ReturnType<typeof setTimeout> | undefined;
    const watchers: FSWatcher[] = [];
    const clients = new Set<ReadableStreamDefaultController<Uint8Array>>();

    const broadcast = (event: string, data: unknown) => {
      const payload = formatSSE(event, data);
      for (const client of clients) {
        try {
          client.enqueue(payload);
        } catch {
          clients.delete(client);
        }
      }
    };

    const runRebuild = async () => {
      if (stopped || rebuilding) return;
      rebuilding = true;
      const started = performance.now();
      let stagingDirectory: string | undefined;
      try {
        stagingDirectory = await mkdtemp(join(tmpdir(), "meowbook-serve-"));
        sourceAliases = await resolveWorkspaceSourceAliases(config.root);
        const nextManifest = await buildStories(config, stagingDirectory, options.temporary, {
          ...buildOptions,
          sourceAliases,
        });
        if (stopped) {
          await rm(stagingDirectory, { recursive: true, force: true });
          stagingDirectory = undefined;
          return;
        }
        const staleDirectory = previousDirectory;
        previousDirectory = activeDirectory;
        activeDirectory = stagingDirectory;
        stagingDirectory = undefined;
        if (staleDirectory) {
          void rm(staleDirectory, { recursive: true, force: true }).catch(() => {});
        }
        const nextSignature = manifestSignature(nextManifest);
        const manifestChanged = nextSignature !== currentSignature;
        currentManifest = nextManifest;
        currentSignature = nextSignature;
        lastError = undefined;
        buildVersion++;
        const durationMs = Math.round(performance.now() - started);
        broadcast("reload", { version: buildVersion, manifestChanged });
        options.onRebuild?.({
          version: buildVersion,
          manifestChanged,
          manifest: currentManifest,
          durationMs,
        });
      } catch (error) {
        if (stagingDirectory) {
          await rm(stagingDirectory, { recursive: true, force: true }).catch(() => {});
        }
        if (!stopped) {
          const message = error instanceof Error ? error.message : String(error);
          lastError = message;
          console.error(`[meowbook] Rebuild failed: ${message}`);
          broadcast("build-error", { message });
          options.onBuildError?.(error);
        }
      } finally {
        rebuilding = false;
        if (pendingRebuild && !stopped) {
          pendingRebuild = false;
          activeRebuild = runRebuild();
        } else {
          activeRebuild = undefined;
        }
      }
    };

    const scheduleRebuild = () => {
      if (stopped) return;
      if (rebuilding) {
        pendingRebuild = true;
        return;
      }
      activeRebuild = runRebuild();
    };

    const triggerWatchEvent = (filename: string | null | undefined) => {
      if (stopped || shouldIgnoreWatchEvent(filename)) return;
      if (debounceTimer !== undefined) clearTimeout(debounceTimer);
      debounceTimer = setTimeout(() => {
        debounceTimer = undefined;
        scheduleRebuild();
      }, debounceMs);
    };

    if (watchMode) {
      const watchDirs = await resolveWatchDirectories(config, options.temporary, sourceAliases);
      for (const dir of watchDirs) {
        const watcher = watch(dir, { recursive: true }, (_event, filename) => {
          triggerWatchEvent(typeof filename === "string" ? filename : null);
        });
        watcher.on("error", (error) => {
          if (!stopped) console.error(`[meowbook] Watcher error (${dir}): ${String(error)}`);
        });
        watchers.push(watcher);
      }
    }

    const server = Bun.serve({
      hostname: "127.0.0.1",
      port: options.port ?? 13003,
      idleTimeout: watchMode ? 0 : 10,
      async fetch(request) {
        if (request.method !== "GET" && request.method !== "HEAD")
          return new Response("Method not allowed", { status: 405 });
        let path: string;
        try {
          path = decodeURIComponent(new URL(request.url).pathname);
        } catch {
          return new Response("Invalid path", { status: 400 });
        }
        if (watchMode && path === SSE_PATH) {
          if (request.method === "HEAD") {
            return new Response(null, {
              headers: {
                "content-type": "text/event-stream",
                "cache-control": "no-cache",
              },
            });
          }
          let controllerRef: ReadableStreamDefaultController<Uint8Array> | undefined;
          const cleanupClient = () => {
            if (controllerRef) {
              clients.delete(controllerRef);
              controllerRef = undefined;
            }
          };
          const stream = new ReadableStream<Uint8Array>({
            start(controller) {
              controllerRef = controller;
              clients.add(controller);
              controller.enqueue(formatSSE("connected", { version: buildVersion }));
              if (lastError !== undefined) {
                controller.enqueue(formatSSE("build-error", { message: lastError }));
              }
              request.signal.addEventListener(
                "abort",
                () => {
                  cleanupClient();
                  try {
                    controller.close();
                  } catch {}
                },
                { once: true },
              );
            },
            cancel() {
              cleanupClient();
            },
          });
          return new Response(stream, {
            headers: {
              "content-type": "text/event-stream",
              "cache-control": "no-cache",
              connection: "keep-alive",
              "x-accel-buffering": "no",
            },
          });
        }
        const servingDirectory = activeDirectory;
        const filePath = resolve(servingDirectory, `.${path === "/" ? "/index.html" : path}`);
        if (!filePath.startsWith(`${servingDirectory}${sep}`))
          return new Response("Forbidden", { status: 403 });
        const file = Bun.file(filePath);
        if (!(await file.exists())) return new Response("Not found", { status: 404 });
        return new Response(request.method === "HEAD" ? null : file, {
          headers: {
            "content-type": file.type,
            "cache-control":
              !watchMode && HASHED_ASSET.test(path)
                ? "public, max-age=31536000, immutable"
                : "no-store",
          },
        });
      },
    });
    return {
      url: server.url.toString(),
      get manifest() {
        return currentManifest;
      },
      get directory() {
        return activeDirectory;
      },
      async stop() {
        if (stopped) return;
        stopped = true;
        if (debounceTimer !== undefined) {
          clearTimeout(debounceTimer);
          debounceTimer = undefined;
        }
        for (const watcher of watchers) watcher.close();
        watchers.length = 0;
        for (const client of clients) {
          try {
            client.close();
          } catch {}
        }
        clients.clear();
        await server.stop(true);
        if (activeRebuild) await activeRebuild;
        await rm(activeDirectory, { recursive: true, force: true });
        if (previousDirectory) {
          await rm(previousDirectory, { recursive: true, force: true });
          previousDirectory = undefined;
        }
      },
    };
  } catch (error) {
    await rm(activeDirectory, { recursive: true, force: true });
    if (previousDirectory) await rm(previousDirectory, { recursive: true, force: true });
    throw error;
  }
}
