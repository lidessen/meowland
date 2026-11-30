#!/usr/bin/env node
import { link, lstat, mkdir, mkdtemp, readFile, rm, unlink, writeFile } from "node:fs/promises";
import { realpathSync } from "node:fs";
import { dirname, isAbsolute, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";

function safeTarget(root, target) {
  if (
    typeof target !== "string" ||
    !target ||
    isAbsolute(target) ||
    target.includes("\\") ||
    target.split("/").some((part) => part === "..")
  )
    throw new Error(`Invalid target path: ${target}`);
  const full = resolve(root, target);
  const rel = relative(root, full);
  if (!rel || rel === ".." || rel.startsWith(`..${sep}`) || isAbsolute(rel))
    throw new Error(`Invalid target path: ${target}`);
  return full;
}

/** Install an item and its dependencies from the standalone registry. */
export async function installBlock({ registryUrl, itemName, targetDir }) {
  const response = await fetch(registryUrl);
  if (!response.ok) throw new Error(`Registry request failed: ${response.status}`);
  const registry = await response.json();
  if (!Array.isArray(registry.items)) throw new Error("Invalid registry");
  const items = new Map();
  for (const item of registry.items) {
    if (typeof item.name !== "string" || items.has(item.name) || !Array.isArray(item.files))
      throw new Error("Invalid registry item");
    items.set(item.name, item);
  }
  const ordered = [];
  const visited = new Set();
  const visiting = new Set();
  function visit(name) {
    if (visited.has(name)) return;
    if (visiting.has(name)) throw new Error(`Circular registry dependency: ${name}`);
    const item = items.get(name);
    if (!item) throw new Error(`Unknown registry item: ${name}`);
    if (item.registryDependencies !== undefined && !Array.isArray(item.registryDependencies))
      throw new Error(`Invalid dependencies for ${name}`);
    visiting.add(name);
    for (const dependency of item.registryDependencies ?? []) visit(dependency);
    visiting.delete(name);
    visited.add(name);
    ordered.push(item);
  }
  visit(itemName);
  const root = resolve(targetDir);
  const rootInfo = await lstat(root);
  if (!rootInfo.isDirectory() || rootInfo.isSymbolicLink())
    throw new Error(`Target directory is unsafe: ${root}`);
  const copies = [];
  const targets = new Set();
  for (const item of ordered) {
    for (const file of item.files) {
      if (typeof file.content !== "string") throw new Error(`Missing file content in ${item.name}`);
      const target = safeTarget(root, file.target ?? file.path);
      if (targets.has(target)) throw new Error(`Duplicate target: ${target}`);
      targets.add(target);
      let current = target;
      let unchanged = false;
      while (current !== root) {
        try {
          const info = await lstat(current);
          if (
            current === target &&
            info.isFile() &&
            (await readFile(current, "utf8")) === file.content
          )
            unchanged = true;
          else if (current === target || info.isSymbolicLink() || !info.isDirectory())
            throw new Error(`Target already exists or is unsafe: ${current}`);
        } catch (error) {
          if (error.code !== "ENOENT") throw error;
        }
        current = dirname(current);
      }
      copies.push({ target, content: file.content, unchanged });
    }
  }
  const stage = await mkdtemp(resolve(root, ".meowland-install-"));
  const written = [];
  try {
    for (const [index, file] of copies.entries()) {
      if (!file.unchanged) await writeFile(resolve(stage, String(index)), file.content, "utf8");
    }
    for (const [index, file] of copies.entries()) {
      if (file.unchanged) continue;
      await mkdir(dirname(file.target), { recursive: true });
      const source = resolve(stage, String(index));
      await link(source, file.target);
      written.push({ source, target: file.target, content: file.content });
    }
  } catch (error) {
    for (const file of written) {
      const original = await lstat(file.source);
      const current = await lstat(file.target).catch(() => undefined);
      if (
        current?.ino === original.ino &&
        current.dev === original.dev &&
        (await readFile(file.target, "utf8")) === file.content
      )
        await unlink(file.target);
    }
    throw error;
  } finally {
    await rm(stage, { recursive: true, force: true });
  }
  const dependencies = [...new Set(ordered.flatMap((item) => item.dependencies ?? []))];
  return {
    installed: ordered.map((item) => item.name),
    files: written.map((file) => file.target),
    dependencies,
  };
}

async function main(args) {
  const [itemName, ...flags] = args;
  let registryUrl;
  let targetDir = process.cwd();
  for (let index = 0; index < flags.length; index++) {
    const flag = flags[index];
    const value = flags[++index];
    if (!value || value.startsWith("--")) throw new Error(`Missing value for ${flag}`);
    if (flag === "--registry") registryUrl = value;
    else if (flag === "--target") targetDir = value;
    else throw new Error(`Unexpected argument: ${flag}`);
  }
  if (!itemName || !registryUrl)
    throw new Error("Usage: node install.mjs <item> --registry <url> [--target <directory>]");
  const result = await installBlock({ registryUrl, itemName, targetDir });
  console.log(`Installed: ${result.installed.join(", ")}`);
  for (const file of result.files) console.log(file);
  if (result.dependencies.length)
    console.log(`Package dependencies: ${result.dependencies.join(", ")}`);
}

if (process.argv[1] && fileURLToPath(import.meta.url) === realpathSync(resolve(process.argv[1])))
  main(process.argv.slice(2)).catch((error) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
