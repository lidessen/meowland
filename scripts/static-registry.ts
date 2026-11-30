import { copyFile, mkdir, readFile, writeFile } from "node:fs/promises";
import { dirname, join, resolve } from "node:path";
import { validateRegistry, type RegistryFile, type RegistryItem } from "./registry";

export interface StaticRegistryFile extends RegistryFile {
  content: string;
}

export interface StaticRegistryItem extends Omit<RegistryItem, "files"> {
  files: StaticRegistryFile[];
}

/** Build the standalone registry served with the documentation site. */
export async function buildStaticRegistry({
  registryPath,
  outputDir,
}: {
  registryPath: string;
  outputDir: string;
}): Promise<void> {
  const registry = await validateRegistry(registryPath);
  const root = dirname(resolve(registryPath));
  const items: StaticRegistryItem[] = [];
  for (const item of registry.items) {
    if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(item.name))
      throw new Error(`Invalid registry item name: ${item.name}`);
    const files = await Promise.all(
      item.files.map(async (file) => ({
        ...file,
        content: await readFile(resolve(root, file.path), "utf8"),
      })),
    );
    items.push({ ...item, files });
  }

  const byName = new Map(items.map((item) => [item.name, item]));
  const visited = new Set<string>();
  const visiting = new Set<string>();
  function visit(name: string): void {
    if (visited.has(name)) return;
    if (visiting.has(name)) throw new Error(`Circular registry dependency: ${name}`);
    const item = byName.get(name);
    if (!item) throw new Error(`Unknown registry item: ${name}`);
    visiting.add(name);
    for (const dependency of item.registryDependencies ?? []) visit(dependency);
    visiting.delete(name);
    visited.add(name);
  }
  for (const item of items) visit(item.name);

  await mkdir(outputDir, { recursive: true });
  await writeFile(
    join(outputDir, "registry.json"),
    JSON.stringify({ ...registry, items }, null, 2),
  );
  for (const item of items) {
    await writeFile(join(outputDir, `${item.name}.json`), JSON.stringify(item, null, 2));
  }
  await copyFile(resolve(import.meta.dir, "install-block.mjs"), join(outputDir, "install.mjs"));
}
