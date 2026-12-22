import { MeowtailComponent, meowtailComponents } from "meowtail/registry";
import componentManifest from "../../packages/meowtail/registry/components-manifest.json";
import {
  buildCatalog as build,
  pascalCase,
  type CatalogRegistryEntry,
  type CatalogMeta,
  type ComponentStatus,
  type FamilyCategory,
  type StoryEntry,
} from "meowbook/catalog";
export * from "meowbook/catalog";
/** Registered components with finite metadata, projected without importing implementation types. */
export function registeredComponents(): CatalogRegistryEntry[] {
  const statuses = new Map<string, ComponentStatus>(
    componentManifest.map(({ name, status }) => {
      if (status !== "Stable" && status !== "Beta" && status !== "Experimental")
        throw new Error(`Invalid contract status for ${name}: ${status}`);
      return [name, status];
    }),
  );
  return (
    meowtailComponents as unknown as readonly {
      meta: CatalogMeta;
    }[]
  ).map((component) => ({
    // A registered part without a public export is named the way its source function is.
    name:
      Object.entries(MeowtailComponent).find(([, name]) => name === component.meta.name)?.[0] ??
      pascalCase(component.meta.name),
    meta: {
      name: component.meta.name,
      parts: component.meta.parts,
      agent: component.meta.agent,
      style: component.meta.style && {
        options: { axes: component.meta.style.options.axes },
        defaults: component.meta.style.defaults,
      },
    },
    status: statuses.get(component.meta.name),
  }));
}

export function buildCatalog(
  stories: readonly StoryEntry[],
  sourceOf: (story: StoryEntry) => string | undefined = () => undefined,
  registry: readonly CatalogRegistryEntry[] = registeredComponents(),
  families: readonly FamilyCategory[] = [],
) {
  return build(stories, sourceOf, registry, families);
}
