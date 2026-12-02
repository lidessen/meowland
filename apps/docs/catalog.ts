import type { StoryEntry } from "meowbook";
import { MeowtailComponent, meowtailComponents } from "meowtail/registry";
import componentManifest from "../../packages/meowtail/registry/components-manifest.json";
import { displayName, type FamilyCategory, type FamilyMember } from "./families";

/** The style binding of component metadata, when it declares one. */
export interface CatalogStyleProps {
  readonly options: { readonly axes: Readonly<Record<string, readonly string[]>> };
  readonly defaults: Readonly<Record<string, string>>;
}

/** The stable identity and display metadata attached to an ordinary component function. */
export interface CatalogMeta {
  readonly name: string;
  readonly parts: readonly string[];
  readonly agent?: readonly string[];
  readonly style?: CatalogStyleProps;
}

/** A registered component as the catalog needs to display it. */
export interface CatalogRegistryEntry {
  readonly name: string;
  readonly meta: CatalogMeta;
  readonly status?: ComponentStatus;
}

/** Contract maturity as recorded in the generated component manifest. */
export type ComponentStatus = "Beta" | "Stable" | "Experimental";

/** One component the site documents. */
export interface CatalogComponent {
  /** URL segment in kebab case. */
  slug: string;
  /** Site path without a leading slash. */
  path: string;
  /** Display name, as the component registry and the stories spell it. */
  title: string;
  /** Sidebar group the component belongs to. */
  group: string;
  /** Stories that show the component. */
  stories: StoryEntry[];
  /** Stories of other components whose example draws this one, for a component without stories of its own. */
  usedIn: StoryEntry[];
  /** Current contract maturity, pending all Stable criteria. */
  status: ComponentStatus;
  /** Component metadata, when the component is registered. */
  meta?: CatalogMeta;
  /**
   * The family parts this page documents beside its own DOM parts, as export names in the order
   * the Meowtail catalog lists them. A part has no page or sidebar entry of its own.
   */
  parts: string[];
  /** One line describing the component, taken from the first story that has one. */
  summary?: string;
}

/** A story that composes several components and therefore has no component of its own. */
export interface CatalogExample {
  slug: string;
  path: string;
  title: string;
  /** The name the site lists it by: the topic before the story title's "·", unless two share it. */
  name: string;
  group: string;
  story: StoryEntry;
}

/** One sidebar group of components. */
export interface CatalogGroup {
  label: string;
  order: number;
  components: CatalogComponent[];
}

/** One entry of the sidebar. */
export interface NavigationEntry {
  /** Absolute path with a trailing slash. */
  href: string;
  label: string;
  /** Site path without a leading slash. */
  path: string;
  /** Other words the navigation filter matches: the catalog's task term, when the label does not say it. */
  terms?: string;
}

/** One sidebar group, holding components and composition examples side by side. */
export interface NavigationGroup {
  label: string;
  order: number;
  entries: NavigationEntry[];
}

/** The whole component reference, derived from the story manifest and the registry. */
export interface Catalog {
  components: CatalogComponent[];
  examples: CatalogExample[];
  groups: CatalogGroup[];
  navigation: NavigationGroup[];
}

/** The group that holds components the stories do not cover yet. */
export const UNCATEGORIZED_GROUP = "Components without examples";

/** The group that holds stories which compose several components. */
export const EXAMPLE_GROUP = "Composition examples";

/** The group that holds the icon components, the brand marks and the theme utilities. */
export const FOUNDATIONS_GROUP = "Icons and theme";

/**
 * The documented pages that belong to no component family and sit in the foundations group:
 * icons, brand marks and theme utilities. Every other component belongs to a family of the
 * Meowtail component catalog, and a page for one it does not list fails the build.
 */
export const FOUNDATION_PAGES: ReadonlySet<string> = new Set([
  "Icon",
  "IconSource",
  "Brand icons",
  "Theme utilities",
]);

/** Turn a display name into a URL segment. */
export function kebabCase(name: string): string {
  return name
    .replace(/([a-z0-9])([A-Z])/g, "$1-$2")
    .replace(/[^a-zA-Z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .toLowerCase();
}

/** A name without case or spaces, for comparing what two names say. */
function plainWords(name: string): string {
  return name.toLowerCase().replace(/\s+/g, "");
}

/** Turn a kebab-case metadata name into the PascalCase of a component function. */
export function pascalCase(name: string): string {
  return name.replace(/(?:^|-)([a-z0-9])/g, (_, letter: string) => letter.toUpperCase());
}

/** Registered components with finite metadata, projected without importing implementation types. */
function registeredComponents(): CatalogRegistryEntry[] {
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
    meta: component.meta,
    status: statuses.get(component.meta.name),
  }));
}

/** The display name of a registered function, keyed by its stable metadata name. */
function displayNames(components: readonly CatalogRegistryEntry[]): Map<string, string> {
  const names = new Map<string, string>();
  for (const component of components) {
    if (!names.has(component.meta.name)) names.set(component.meta.name, component.name);
  }
  return names;
}

/** How many borrowed stories a component without stories of its own shows. */
const USED_IN_LIMIT = 3;

/**
 * The stories whose example draws a component, as JSX or through `h`, or that name it in their
 * `covers` list by name or metadata name, which is how a story shows a registered part no public component exposes. Stories that document one
 * component come before composed scenes, then the examples that draw it most often, then the
 * shorter ones, so the first is the one where the component is easiest to see.
 */
function storiesUsing(
  title: string,
  stories: readonly StoryEntry[],
  sourceOf: (story: StoryEntry) => string | undefined,
  metaName?: string,
): StoryEntry[] {
  const pattern = new RegExp(`<${title}[\\s/>]|\\bh\\(${title}\\b`, "g");
  const seen = new Set<string>();
  const matches: { story: StoryEntry; uses: number; length: number }[] = [];
  for (const story of stories) {
    if (seen.has(story.id)) continue;
    const source = sourceOf(story);
    const uses =
      (source?.match(pattern)?.length ?? 0) +
      (story.covers?.filter((entry) => entry === title || entry === metaName).length ?? 0);
    if (uses === 0) continue;
    seen.add(story.id);
    matches.push({ story, uses, length: source?.length ?? 0 });
  }
  return matches
    .sort(
      (left, right) =>
        Number(!left.story.component) - Number(!right.story.component) ||
        right.uses - left.uses ||
        left.length - right.length,
    )
    .slice(0, USED_IN_LIMIT)
    .map((match) => match.story);
}

/** The earliest order the stories declare for a group. */
function groupOrders(stories: readonly StoryEntry[]): Map<string, number> {
  const orders = new Map<string, number>();
  for (const story of stories) {
    if (!story.group || story.groupOrder === undefined) continue;
    const current = orders.get(story.group);
    if (current === undefined || story.groupOrder < current)
      orders.set(story.group, story.groupOrder);
  }
  return orders;
}

/**
 * Build the component reference from the story manifest and ordinary component metadata. The
 * manifest decides what is shown; `.meta` supplies stable names, style axes and DOM parts. When
 * the Meowtail component families are given, they decide the groups and the order, and the story
 * groups only decide where examples are shown; without them the story groups decide.
 */
export function buildCatalog(
  stories: readonly StoryEntry[],
  sourceOf: (story: StoryEntry) => string | undefined = () => undefined,
  registry: readonly CatalogRegistryEntry[] = registeredComponents(),
  families: readonly FamilyCategory[] = [],
): Catalog {
  const byTitle = new Map(registry.map((component) => [component.name, component]));
  const orders = groupOrders(stories);

  const components: CatalogComponent[] = [];
  const examples: CatalogExample[] = [];
  const usedSlugs = new Set<string>();
  const seen = new Set<string>();

  for (const story of stories) {
    if (!story.component) {
      const slug = kebabCase(story.id);
      if (examples.some((example) => example.slug === slug)) continue;
      examples.push({
        slug,
        path: `examples/${slug}`,
        title: story.title,
        name: story.title,
        group: story.group ?? EXAMPLE_GROUP,
        story,
      });
      continue;
    }
    if (seen.has(story.component)) continue;
    seen.add(story.component);
    const registered = byTitle.get(story.component);
    const base = registered?.meta.name ?? kebabCase(story.component);
    let slug = base;
    let suffix = 2;
    while (usedSlugs.has(slug)) slug = `${base}-${suffix++}`;
    usedSlugs.add(slug);
    components.push({
      slug,
      path: `components/${slug}`,
      title: story.component,
      group: story.group ?? UNCATEGORIZED_GROUP,
      stories: [],
      usedIn: [],
      status: registered?.status ?? "Experimental",
      meta: registered?.meta,
      parts: [],
    });
  }

  const byComponent = new Map<string, CatalogComponent>();
  for (const component of components) byComponent.set(component.title, component);
  for (const story of stories) {
    if (!story.component) continue;
    byComponent.get(story.component)?.stories.push(story);
  }
  for (const component of components) {
    component.summary = component.stories.find((story) => story.description)?.description;
  }

  // Registered components the stories do not cover still have metadata worth documenting.
  const covered = new Set(components.map((component) => component.meta?.name));
  const titles = displayNames(registry);
  for (const registered of registry) {
    const name = registered.meta.name;
    if (covered.has(name)) continue;
    let slug = name;
    let suffix = 2;
    while (usedSlugs.has(slug)) slug = `${name}-${suffix++}`;
    usedSlugs.add(slug);
    const title = titles.get(name) ?? registered.name;
    const usedIn = storiesUsing(title, stories, sourceOf, name);
    components.push({
      slug,
      path: `components/${slug}`,
      title,
      group: usedIn[0]?.group ?? UNCATEGORIZED_GROUP,
      stories: [],
      usedIn,
      status: registered.status ?? "Experimental",
      meta: registered.meta,
      parts: [],
    });
  }

  // An example reads by its topic, "Content views · Sources" as "Content Views", while that is unique.
  const topic = (title: string) => displayName(title.split("·")[0]!.trim());
  for (const example of examples) {
    const shared = examples.filter((other) => topic(other.title) === topic(example.title));
    example.name = shared.length === 1 ? topic(example.title) : example.title;
  }

  // The families regroup the components and fix their order, parts right after their owner.
  const members = new Map<string, { member: FamilyMember; category: string; index: number }>();
  families.forEach((category) =>
    category.members.forEach((member) =>
      members.set(member.name, { member, category: category.label, index: members.size }),
    ),
  );
  if (families.length > 0) {
    families.forEach((category, index) => orders.set(category.label, index));
    orders.set(FOUNDATIONS_GROUP, families.length);
    orders.set(EXAMPLE_GROUP, families.length + 1);
    // A page belongs to its family's category. One no family lists is a gap in the component
    // catalog, never a place for a fallback group: only the foundation pages sit apart.
    const unlisted: string[] = [];
    for (const component of components) {
      const category = members.get(component.title)?.category;
      if (category) component.group = category;
      else if (FOUNDATION_PAGES.has(component.title)) component.group = FOUNDATIONS_GROUP;
      else unlisted.push(component.title);
    }
    if (unlisted.length > 0)
      throw new Error(
        `Add ${unlisted.join(", ")} to a family in packages/meowtail/COMPONENTS.md: every public component belongs to a family.`,
      );
    for (const example of examples) example.group = EXAMPLE_GROUP;

    // A family part is documented on its family's lead page: its props and its stories move
    // there, and it keeps neither a page nor a sidebar entry.
    const lead = new Map<string, CatalogComponent>();
    for (const { member } of members.values()) {
      const page = components.find((component) => component.title === member.name);
      if (!member.part && page && !lead.has(member.term)) lead.set(member.term, page);
    }
    for (const component of components.slice()) {
      const member = members.get(component.title)?.member;
      const owner = member?.part ? lead.get(member.term) : undefined;
      if (!member || !owner) continue;
      owner.parts.push(component.title);
      for (const story of component.stories)
        if (!owner.stories.some((existing) => existing.id === story.id)) owner.stories.push(story);
      components.splice(components.indexOf(component), 1);
    }
    // The lead lists its parts in the order the catalog gives them.
    for (const owner of lead.values())
      owner.parts.sort(
        (left, right) => (members.get(left)?.index ?? 0) - (members.get(right)?.index ?? 0),
      );
  }
  const memberIndex = (component: CatalogComponent): number =>
    members.get(component.title)?.index ?? Number.MAX_SAFE_INTEGER;

  const groupOrder = (group: string): number => orders.get(group) ?? Number.MAX_SAFE_INTEGER;
  const groups = new Map<string, CatalogComponent[]>();
  for (const component of components) {
    const list = groups.get(component.group);
    if (list) list.push(component);
    else groups.set(component.group, [component]);
  }
  const ordered = [...groups.entries()]
    .map(([label, list]) => ({
      label,
      order: groupOrder(label),
      components: list.sort(
        (left, right) =>
          memberIndex(left) - memberIndex(right) ||
          displayName(left.title).localeCompare(displayName(right.title)),
      ),
    }))
    .sort((left, right) =>
      left.order === right.order ? left.label.localeCompare(right.label) : left.order - right.order,
    );

  const navigation = new Map<string, NavigationGroup>();
  const navigationGroup = (label: string): NavigationGroup => {
    const existing = navigation.get(label);
    if (existing) return existing;
    const created: NavigationGroup = { label, order: groupOrder(label), entries: [] };
    navigation.set(label, created);
    return created;
  };
  for (const group of ordered) {
    const target = navigationGroup(group.label);
    for (const component of group.components) {
      const member = members.get(component.title)?.member;
      // Only words the label does not already say: spacing and case do not count.
      const label = plainWords(displayName(component.title));
      const terms = member && !label.includes(plainWords(member.term)) ? member.term : undefined;
      target.entries.push({
        href: `/${component.path}/`,
        label: displayName(component.title),
        path: component.path,
        ...(terms ? { terms } : {}),
      });
    }
  }
  for (const example of examples) {
    const target = navigationGroup(example.group);
    target.entries.push({ href: `/${example.path}/`, label: example.name, path: example.path });
  }

  return {
    components,
    examples,
    groups: ordered,
    navigation: [...navigation.values()].sort((left, right) =>
      left.order === right.order ? left.label.localeCompare(right.label) : left.order - right.order,
    ),
  };
}

/** The style axes of component metadata, with the choices each axis allows. */
export function styleAxes(style?: CatalogStyleProps): {
  axis: string;
  choices: readonly string[];
  default: string;
}[] {
  if (!style) return [];
  return Object.entries(style.options.axes).map(([axis, choices]) => ({
    axis,
    choices,
    default: String(style.defaults[axis]),
  }));
}

/** Stories displayed on a page; borrowed stories are limited by the catalog. */
export function storyCoverage(component: CatalogComponent): {
  ownStoryCount: number;
  borrowedCount: number;
  totalCount: number;
} {
  const ownStoryCount = component.stories.length;
  const borrowedCount = component.usedIn.length;
  return { ownStoryCount, borrowedCount, totalCount: ownStoryCount + borrowedCount };
}
