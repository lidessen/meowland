import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { ComponentEntry } from "./manifest";
import { installRegistryItem, listRegistryItems, validateRegistry } from "./registry";

const defaultRegistry = resolve(import.meta.dir, "../packages/meowtail/registry/registry.json");
const manifestPath = resolve(
  import.meta.dir,
  "../packages/meowtail/registry/components-manifest.json",
);

async function components(): Promise<ComponentEntry[]> {
  return JSON.parse(await readFile(manifestPath, "utf8")) as ComponentEntry[];
}

async function main(args: string[]): Promise<void> {
  const [command, ...rest] = args;
  let registryPath = defaultRegistry;
  let targetDir = process.cwd();
  const positional: string[] = [];
  for (let index = 0; index < rest.length; index++) {
    const arg = rest[index]!;
    if (arg === "--registry" || arg === "--target") {
      const value = rest[++index];
      if (!value || value.startsWith("--")) throw new Error(`Missing value for ${arg}`);
      if (arg === "--registry") registryPath = resolve(value);
      else {
        if (command !== "add") throw new Error("--target is only valid for add");
        targetDir = resolve(value);
      }
    } else if (!arg.startsWith("-") && ["add", "search", "view"].includes(command ?? ""))
      positional.push(arg);
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  if (command === "add" && positional.length === 1 && positional[0]!.trim()) {
    const result = await installRegistryItem({ itemName: positional[0]!, targetDir, registryPath });
    console.log(`Installed: ${result.installed.join(", ")}`);
    for (const file of result.files) console.log(file);
  } else if (command === "list") {
    for (const item of await listRegistryItems(registryPath))
      console.log(`${item.name}\t${item.description ?? item.title ?? item.type}`);
  } else if (command === "validate") {
    const registry = await validateRegistry(registryPath);
    console.log(`Valid registry: ${registry.items.length} items`);
  } else if (command === "search" && positional.join(" ").trim()) {
    const query = positional.join(" ").trim().toLowerCase();
    const registry = await validateRegistry(registryPath);
    for (const item of registry.items) {
      if (
        [item.name, item.title, item.description, ...(item.categories ?? [])].some((value) =>
          value?.toLowerCase().includes(query),
        )
      )
        console.log(
          `[${item.type.replace(/^registry:/, "")}] ${item.name}\t${item.description ?? item.title ?? ""}`,
        );
    }
    for (const component of await components()) {
      if (
        [
          component.name,
          component.symbol,
          component.description,
          ...component.parts,
          ...component.behaviors,
          ...component.keyboard.flatMap(({ keys, action }) => [...keys, action]),
        ].some((value) => value.toLowerCase().includes(query))
      )
        console.log(`[component] ${component.name}\t${component.description}`);
    }
  } else if (command === "view" && positional.length === 1 && positional[0]!.trim()) {
    const name = positional[0]!;
    const registry = await validateRegistry(registryPath);
    const item = registry.items.find((entry) => entry.name === name);
    if (item) {
      console.log(
        `Title: ${item.title ?? item.name}\nType: ${item.type}\nCategories: ${(item.categories ?? []).join(", ")}\nDescription: ${item.description ?? ""}`,
      );
      console.log(
        `Dependencies: ${(item.dependencies ?? []).join(", ")}\nDev dependencies: ${(item.devDependencies ?? []).join(", ")}\nRegistry dependencies: ${(item.registryDependencies ?? []).join(", ")}`,
      );
      console.log(`Files: ${item.files.map((file) => file.path).join(", ")}`);
    } else {
      const component = (await components()).find(
        (entry) => entry.name === name || entry.symbol === name,
      );
      if (!component) throw new Error(`Unknown item or component: ${name}`);
      console.log(
        `Symbol: ${component.symbol}\nDescription: ${component.description}\nParts: ${component.parts.join(", ")}`,
      );
      console.log(
        `Options: ${JSON.stringify(component.options)}\nProps: ${component.props.map((prop) => `${prop.name}${prop.optional ? "?" : ""}: ${prop.type}`).join(", ")}\nExample: ${component.examples[0] ?? "None"}`,
      );
      for (const { keys, action } of component.keyboard)
        console.log(`Keyboard\t${keys.join(", ")}\t${action}`);
    }
  } else
    throw new Error(
      "Usage: meowland add <item> [--target <dir>] [--registry <path>] | search <query> [--registry <path>] | view <name> [--registry <path>] | list [--registry <path>] | validate [--registry <path>]",
    );
}

if (import.meta.main)
  main(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
