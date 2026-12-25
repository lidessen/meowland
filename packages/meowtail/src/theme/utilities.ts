import { css, defineClassValue, type ClassValue, type CSSFragment } from "meowcss";
import { uiTokens } from "./tokens";

const kebab = (value: string) => value.replace(/([a-z0-9])([A-Z])/g, "$1-$2").toLowerCase();

const spaceKeys = [
  "group",
  "section",
  "panel",
  "prose",
  "insetBlock",
  "insetInline",
  "pageBlock",
  "pageInline",
  "pageBlockCompact",
  "pageInlineCompact",
] as const;

const { ink, type, surface, line, radius, shadow, state, motion, action, accent, status, inverse } =
  uiTokens;

function interactiveDeclarations(on: "flat" | "raised", pressed: "active" | "shadow"): string {
  const overlay =
    on === "raised"
      ? (tone: string) => `background-image:linear-gradient(${tone},${tone});`
      : (tone: string) => `background-color:${tone};`;
  const active =
    pressed === "shadow" ? `box-shadow:${shadow.pressed};` : overlay(String(state.active));
  return `cursor:pointer;transition:background-color ${motion.response} ${motion.ease},box-shadow ${motion.response} ${motion.ease},color ${motion.response} ${motion.ease};@media (hover:hover){&:hover:not(:disabled,[aria-disabled="true"]){${overlay(String(state.hover))}}}&:active:not(:disabled,[aria-disabled="true"]){${active}transition-duration:${motion.instant}}&:focus-visible{outline:2px solid ${state.focus};outline-offset:2px}&:is(:disabled,[aria-disabled="true"]){color:${ink.tertiary};box-shadow:none;cursor:not-allowed}@media (prefers-reduced-motion:reduce){transition:none}`;
}

/* @__NO_SIDE_EFFECTS__ */
function createCatalog() {
  // Each catalog owns its stylesheet order and identity.
  const identity = {};
  let order = 0;
  function group<const Key extends string>(
    path: string,
    keys: readonly Key[],
    declarations: (key: Key) => string,
  ): Readonly<Record<Key, ClassValue>> {
    const values = Object.create(null) as Record<Key, ClassValue>;
    for (const key of keys)
      values[key] = defineClassValue(
        `ui-${path}-${kebab(key)}`,
        order++,
        declarations(key),
        identity,
      );
    return Object.freeze(values);
  }
  function mapGroup<const T extends Readonly<Record<string, unknown>>>(
    path: string,
    entries: T,
    declaration: (value: T[keyof T]) => string = String,
  ): Readonly<Record<keyof T & string, ClassValue>> {
    return group(path, Object.keys(entries) as (keyof T & string)[], (key) =>
      declaration(entries[key]),
    );
  }

  const spaceDecl = (path: string, prop: string) =>
    group(path, spaceKeys, (key) => `${prop}:${uiTokens.space[key]};`);
  return Object.freeze({
    p: spaceDecl("p", "padding"),
    px: spaceDecl("px", "padding-inline"),
    py: spaceDecl("py", "padding-block"),
    gap: group("gap", ["group", "section", "panel", "prose"] as const, (key) =>
      `gap:${uiTokens.space[key]};`,
    ),
    bg: mapGroup(
      "bg",
      {
        canvas: surface.canvas,
        reading: surface.reading,
        raised: surface.raised,
        overlay: surface.overlay,
        fill: surface.fill,
        field: surface.field,
        tint: surface.tint,
        knockout: surface.knockout,
        scrim: surface.scrim,
        primary: action.primary,
        primaryHover: action.primaryHover,
        onPrimary: action.onPrimary,
        soft: action.soft,
        danger: action.danger,
        onDanger: action.onDanger,
        accent: accent.base,
        accentSoft: accent.soft,
        accentSelected: accent.selected,
      },
      (token) => `background-color:${token};`,
    ),
    color: mapGroup(
      "color",
      {
        primary: ink.primary,
        secondary: ink.secondary,
        tertiary: ink.tertiary,
        chip: ink.chip,
        inverse: inverse.ink,
        inverseAction: inverse.action,
        actionPrimary: action.primary,
        onPrimary: action.onPrimary,
        soft: action.soft,
        danger: action.danger,
        onDanger: action.onDanger,
        accent: accent.base,
        accentInk: accent.ink,
        info: status.info,
        success: status.success,
        warning: status.warning,
        unknown: status.unknown,
        focus: state.focus,
      },
      (token) => `color:${token};`,
    ),
    radius: group("radius", ["xs", "sm", "md", "lg", "xl", "xxl", "full"] as const, (key) =>
      `border-radius:${radius[key]};`,
    ),
    text: mapGroup(
      "text",
      {
        eyebrow: `color:${ink.tertiary};font:${type.weight.medium} ${type.micro}/${type.line.micro} ${type.sans};letter-spacing:${type.trackingCaps};text-transform:uppercase;`,
        caption: `color:${ink.secondary};font:${type.weight.regular} ${type.caption}/${type.line.caption} ${type.sans};`,
        label: `color:${ink.primary};font:${type.weight.medium} ${type.label}/${type.line.label} ${type.sans};`,
        body: `color:${ink.primary};font:${type.weight.regular} ${type.body}/${type.leading} ${type.sans};`,
        secondary: `color:${ink.secondary};font:${type.weight.regular} ${type.body}/${type.leading} ${type.sans};`,
        reading: `color:${ink.primary};font:${type.weight.regular} ${type.readingSize}/${type.line.reading} ${type.reading};`,
        title: `color:${ink.primary};font:${type.weight.display} ${type.title}/${type.line.title} ${type.display};letter-spacing:${type.trackingTight};`,
        heading: `color:${ink.primary};font:${type.weight.display} ${type.heading}/${type.line.heading} ${type.display};letter-spacing:${type.trackingTight};`,
        pageTitle: `color:${ink.primary};font:${type.weight.display} ${type.pageTitle}/${type.line.pageTitle} ${type.display};letter-spacing:${type.trackingTight};`,
      },
    ),
    surface: mapGroup(
      "surface",
      {
        canvas: `background:${surface.canvas};color:${ink.primary};`,
        raised: `border:${line.raisedWidth} solid ${line.edge};border-radius:${radius.card};background:${surface.raised};box-shadow:${shadow.raised};color:${ink.primary};--meowtail-focus-halo:${surface.raised};`,
        overlay: `border:0;border-radius:${radius.overlay};background:${surface.overlay};box-shadow:${shadow.float};color:${ink.primary};--meowtail-focus-halo:${surface.overlay};`,
        fill: `border:0;border-radius:${radius.lg};background:${surface.fill};box-shadow:none;color:${ink.primary};`,
        // Chrome floating over scrolling content: translucent over a blur, solid where the blur is
        // unavailable or the reader asks for less transparency.
        glass: `border:${line.raisedWidth} solid ${line.edge};border-radius:${radius.overlay};background:${surface.overlay};box-shadow:${shadow.dock};color:${ink.primary};--meowtail-focus-halo:${surface.overlay};@supports (backdrop-filter:blur(1px)) or (-webkit-backdrop-filter:blur(1px)){background:${surface.glass};-webkit-backdrop-filter:${uiTokens.effect.backdrop};backdrop-filter:${uiTokens.effect.backdrop}}@media (prefers-reduced-transparency:reduce){background:${surface.overlay};-webkit-backdrop-filter:none;backdrop-filter:none}`,
      },
    ),
    focus: group(
      "focus",
      ["ring", "inset"] as const,
      (key) => `outline:2px solid ${state.focus};outline-offset:${key === "inset" ? "-2px" : "2px"};`,
    ),
    interactive: group(
      "interactive",
      ["flat", "raised", "flatShadow", "raisedShadow"] as const,
      (key) =>
        interactiveDeclarations(
          key.startsWith("flat") ? "flat" : "raised",
          key.endsWith("Shadow") ? "shadow" : "active",
        ),
    ),
    shadow: group(
      "shadow",
      [
        "raised",
        "field",
        "action",
        "filled",
        "thumb",
        "pressed",
        "knob",
        "sheet",
        "float",
        "dock",
      ] as const,
      (key) => `box-shadow:${shadow[key]};`,
    ),
    border: group(
      "border",
      ["width", "edge", "divider", "control", "controlHover"] as const,
      (key) =>
        key === "width"
          ? `border-width:${line.width};`
          : `border:${line.width} solid ${line[key]};`,
    ),
    font: group("font", ["sans", "mono"] as const, (key) => `font-family:${type[key]};`),
  });
}

/** Meowtail's typed class values over `uiTokens`. */
export const ui = /* @__PURE__ */ createCatalog();

/** One rule per catalog value, in catalog order, for themes to place after component rules. */
/* @__NO_SIDE_EFFECTS__ */
function catalogStyles(
  catalog: Readonly<Record<string, Readonly<Record<string, ClassValue>>>>,
): CSSFragment {
  const values = Object.values(catalog).flatMap((group) => Object.values(group));
  // A template call with one hole per value, so `css` expands each value's declarations.
  const strings = values.map((value, index) =>
    index === 0 ? `.${value.className} {\n` : `\n}\n.${value.className} {\n`,
  );
  strings.push("\n}");
  Object.defineProperty(strings, "raw", { value: strings });
  return css(strings as unknown as TemplateStringsArray, ...values);
}

export const utilityStyles: CSSFragment = /* @__PURE__ */ catalogStyles(ui);
