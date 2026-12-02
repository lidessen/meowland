import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import type { ComponentEntry } from "./manifest";

const manifestPath = resolve(
  import.meta.dir,
  "../packages/meowtail/registry/components-manifest.json",
);

async function components(): Promise<ComponentEntry[]> {
  return JSON.parse(await readFile(manifestPath, "utf8")) as ComponentEntry[];
}

async function main(args: string[]): Promise<void> {
  const [command, ...rest] = args;
  const positional: string[] = [];
  for (const arg of rest) {
    if (!arg.startsWith("-") && ["search", "view"].includes(command ?? "")) positional.push(arg);
    else throw new Error(`Unexpected argument: ${arg}`);
  }
  if (command === "search" && positional.join(" ").trim()) {
    const query = positional.join(" ").trim().toLowerCase();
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
    const component = (await components()).find(
      (entry) => entry.name === name || entry.symbol === name,
    );
    if (!component) throw new Error(`Unknown component: ${name}`);
    console.log(
      `Symbol: ${component.symbol}\nDescription: ${component.description}\nParts: ${component.parts.join(", ")}`,
    );
    console.log(
      `Options: ${JSON.stringify(component.options)}\nProps: ${component.props.map((prop) => `${prop.name}${prop.optional ? "?" : ""}: ${prop.type}`).join(", ")}\nExample: ${component.examples[0] ?? "None"}`,
    );
    for (const { keys, action } of component.keyboard)
      console.log(`Keyboard\t${keys.join(", ")}\t${action}`);
  } else throw new Error("Usage: meowland search <query> | view <component>");
}

if (import.meta.main)
  main(process.argv.slice(2)).catch((error: unknown) => {
    console.error(error instanceof Error ? error.message : String(error));
    process.exitCode = 1;
  });
