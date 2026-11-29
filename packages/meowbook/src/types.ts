import type { Child, Runtime, Cleanup, Component } from "meowjsx";

export interface StoryContext {
  runtime: Runtime;
  root: HTMLElement;
  signal: AbortSignal;
  onCleanup(cleanup: Cleanup): void;
  report(message: string): void;
}
export interface EnvironmentContext {
  root: HTMLElement;
  signal: AbortSignal;
  onCleanup(cleanup: Cleanup): void;
  /** Default wrapper; a story can replace it or opt out without losing the environment. */
  setContainer(container: StoryContainer): void;
}
export type StoryContainer = (children: Child, context: StoryContext) => Child;
export type PreviewEnvironment = (context: EnvironmentContext) => Runtime | Promise<Runtime>;
export interface ComponentReplacement {
  component: Component<any, any>;
  replacement: Component<any, any>;
}
/** A JSON value; the answer to a mocked route is its `200` response body. */
export type MockJson = null | boolean | number | string | readonly MockJson[] | MockJsonObject;
export interface MockJsonObject {
  readonly [key: string]: MockJson;
}
export interface MockContext {
  request: Request;
  url: URL;
  /** The decoded `:name` segments of the route. */
  params: Record<string, string>;
}
/** A JSON value, a `Response` used as is, `undefined` for an empty `204`, or a promise of any. */
export type MockHandler = (
  context: MockContext,
) => MockJson | Response | undefined | void | Promise<MockJson | Response | undefined | void>;
/** A JSON value answers `200` JSON; a function decides per request. */
export type MockAnswer = MockJson | MockHandler;
export interface Story {
  id: string;
  title?: string;
  group?: string;
  groupOrder?: number;
  /** Component directory and short scenario label; title remains searchable. */
  component?: string;
  variant?: string;
  description?: string;
  covers?: readonly string[];
  container?: StoryContainer | false;
  render(context: StoryContext): Child;
  setup?(context: StoryContext): void | Promise<void>;
  ready?(context: StoryContext): void | Promise<void>;
  replacements?: readonly ComponentReplacement[];
  /**
   * Answers for `fetch`, keyed by `"<METHOD> <path>"` or `"<path>"`, applied from before `render`
   * until the story is released. A request that matches no route reaches the real `fetch`.
   */
  mocks?: Readonly<Record<string, MockAnswer>>;
}
export interface StoryEntry {
  id: string;
  title: string;
  file: string;
  exportName: string;
  line: number;
  group?: string;
  groupOrder?: number;
  component?: string;
  variant?: string;
  /** Literal metadata available before loading the story; dynamic values arrive with the canvas. */
  description?: string;
  covers?: readonly string[];
}
export interface StoryConfig {
  /** Workspace root; relative paths below resolve from here. */
  root: string;
  stories: readonly string[];
  /**
   * The module whose default export prepares each story's runtime. Omitted, the canvas uses
   * Meowbook's built-in standard preview (`meowbook/web/default-preview`).
   */
  preview?: string;
  tsconfig: string;
  /** How the gallery presents itself inside a host site; omitted, it is Meowbook's own chrome. */
  gallery?: GalleryConfig;
}
/** A link the gallery shows in its header. */
export interface GalleryLink {
  label: string;
  href: string;
}
/** A theme the canvas environment can paint, named by the canvas `theme` URL parameter. */
export interface GalleryTheme {
  /** The value the environment reads from `?theme=`. */
  value: string;
  label: string;
  /** The Meowtail theme that paints the gallery's own chrome while this theme is chosen. */
  chrome?: "standard" | "journal" | "meow" | "ottr" | "doodle" | "pine" | "iris";
}
export interface GalleryConfig {
  /** The brand at the top of the catalog. Defaults: "Meowbook", "UI", a notebook mark, "./". */
  brand?: {
    name?: string;
    /** Short tag beside the name; an empty string hides it. */
    tag?: string;
    /** Image URL for the 28px mark, used as given, or one URL for each scheme. */
    logo?: string | { light: string; dark: string };
    href?: string;
  };
  /** Related pages shown in the header, such as another gallery of the same site. */
  links?: readonly GalleryLink[];
  /**
   * The page that documents a story, shown in the header while the story is current. Runs once
   * per story at build time; only its results reach the browser.
   */
  docsLink?(story: StoryEntry): GalleryLink | undefined;
  /**
   * The name the gallery shows for a story's component: its catalog row, the story header and the
   * tab title. Runs once per story at build time; only its results reach the browser. Stories that
   * share a group and component must get the same name. Without it, the gallery shows
   * `component`, else `title`.
   */
  componentLabel?(story: StoryEntry): string | undefined;
  /**
   * One appearance for the tool and the story. A host site passes its own storage keys so its
   * pages and the gallery share the reader's choice. A missing key means "auto" and the first
   * theme, so those choices are stored by removing the key.
   */
  appearance?: {
    /** `localStorage` key holding "light" or "dark". Default `meowbook:color-scheme`. */
    schemeStorageKey?: string;
    /** `localStorage` key holding a theme value; required for the choice to persist. */
    themeStorageKey?: string;
    /** Themes the environment can paint; fewer than two shows no theme choice. */
    themes?: readonly GalleryTheme[];
  };
}
/** The browser-side form of `GalleryConfig`, written to `gallery.json` by the build. */
export interface GallerySettings extends Omit<GalleryConfig, "docsLink" | "componentLabel"> {
  docsLinks?: Readonly<Record<string, GalleryLink>>;
  /** Each story's component name from `componentLabel`, by story id. */
  componentLabels?: Readonly<Record<string, string>>;
}
