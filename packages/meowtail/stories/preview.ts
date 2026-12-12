import { previewStyles } from "./preview.styles";
import { galleryThemes, type GalleryTheme } from "./preview-themes";
import { languageStyles } from "./language.styles";
import { doodleFontFaces, irisFontFaces, journalFontFaces, pineFontFaces } from "./journal-fonts";
import { defaultRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail, NativeSelect, NativeSelectOption } from "meowtail";
import { css } from "meowcss/meowjsx";
import { compileTokens, type TokenSet } from "meowcss";
import {
  chatStyles,
  defineMeowtailTheme,
  doodlePreset,
  doodleUiTokens,
  irisPreset,
  irisUiTokens,
  journalPreset,
  journalUiTokens,
  meowPreset,
  meowUiTokens,
  ottrPreset,
  ottrUiTokens,
  pinePreset,
  pineUiTokens,
  standardOptions,
  standardPreset,
  type MeowtailPreset,
} from "meowtail/theme";
import { applyTheme, mountStyles } from "meowcss/web";
import { installFocusModality } from "meowtail/web";
import type { PreviewEnvironment } from "meowbook";

defaultRuntime.use(createMeowtail());

/** Presets the gallery can paint every story with; the markup is the same for each. */
const presets = {
  standard: standardPreset,
  journal: journalPreset,
  meow: meowPreset,
  ottr: ottrPreset,
  doodle: doodlePreset,
  pine: pinePreset,
  iris: irisPreset,
} satisfies Record<GalleryTheme, MeowtailPreset>;
const fontFaces: Partial<Record<GalleryTheme, string>> = {
  journal: journalFontFaces,
  doodle: doodleFontFaces,
  pine: pineFontFaces,
  iris: irisFontFaces,
};

/** A `?theme=` parameter wins, so captures and links are reproducible; otherwise the last choice. */
function chosenTheme(): GalleryTheme {
  const requested = new URLSearchParams(location.search).get("theme");
  if (requested && Object.hasOwn(presets, requested)) return requested as GalleryTheme;
  try {
    const saved = sessionStorage.getItem("meowui-preview:theme");
    if (saved && Object.hasOwn(presets, saved)) return saved as GalleryTheme;
  } catch {
    // Storage can be unavailable in embedded or privacy-restricted previews.
  }
  return "standard";
}
/**
 * An embedded canvas is a frame inside a page that already carries its own
 * chrome. The theme toolbar would repeat in every frame, so an embedded canvas
 * leaves it out and follows the reader's system scheme.
 */
function isEmbedded(): boolean {
  const query = new URLSearchParams(location.search);
  return query.has("embedded") || query.has("view");
}
/** A full-screen view shows one story at page size, with no inset and no gallery chrome. */
function isView(): boolean {
  return new URLSearchParams(location.search).has("view");
}
const embeddedThemeTokens: ReadonlyArray<readonly [Exclude<GalleryTheme, "standard">, TokenSet]> = [
  ["journal", journalUiTokens],
  ["meow", meowUiTokens],
  ["ottr", ottrUiTokens],
  ["doodle", doodleUiTokens],
  ["pine", pineUiTokens],
  ["iris", irisUiTokens],
];

function embeddedScopedThemeCss(): string {
  return embeddedThemeTokens
    .map(([name, tokens]) => {
      const selector = `[data-docs-theme="${name}"]`;
      return compileTokens(tokens, {
        constants: `:where(${selector}[data-meowcss-theme], ${selector} [data-meowcss-theme]):where(:scope,*)`,
        sources: [
          {
            options: "scheme",
            selector: `:where(${selector}[data-meowcss-scope], ${selector} [data-meowcss-scope]):where(:scope,*)`,
          },
          {
            options: standardOptions,
            selector: `:where(${selector}[data-meowcss-scope], ${selector} [data-meowcss-scope]):where(:scope,*)`,
          },
        ],
      });
    })
    .join("\n");
}

const preview: PreviewEnvironment = ({ root, onCleanup }) => {
  root.classList.add("meowui-story");
  const scope = document.documentElement;
  const embedded = isEmbedded();
  const liveTheme =
    embedded &&
    scope.dataset.meowbookCapture !== "true" &&
    new URLSearchParams(location.search).get("liveTheme") === "1";
  let themeKey = chosenTheme();
  if (liveTheme && window.parent !== window) {
    try {
      const selection =
        window.frameElement?.getAttribute("data-block-theme") ||
        window.parent.document.documentElement.getAttribute("data-docs-theme");
      themeKey = galleryThemes.find(([name]) => name === selection)?.[0] ?? "standard";
    } catch {
      // A cross-origin embedding cannot supply its current selection; use the requested URL.
    }
  }
  // Stories cover every component, so each theme carries the chat family too.
  const theme = defineMeowtailTheme({
    preset: liveTheme ? standardPreset : presets[themeKey],
    families: [chatStyles],
    // Put live overrides in the same CSS scope as the defaults so source order wins.
    styles: liveTheme
      ? [
          css`
            ${embeddedScopedThemeCss()}
          `,
        ]
      : [],
  });
  const embeddedCss = liveTheme
    ? [journalFontFaces, doodleFontFaces, pineFontFaces, irisFontFaces, theme.cssText].join("\n")
    : (fontFaces[themeKey] ?? "") + "\n" + theme.cssText;
  onCleanup(
    mountStyles(root.ownerDocument, embeddedCss + previewStyles.text + languageStyles.text),
  );
  onCleanup(applyTheme(scope, theme));
  if (liveTheme) {
    scope.dataset.docsLiveTheme = "";
    if (themeKey === "standard") scope.removeAttribute("data-docs-theme");
    else scope.setAttribute("data-docs-theme", themeKey);
    // Live token switching must also restore the preset's density without remounting the story.
    const applyDensity = () => {
      const name =
        galleryThemes.find(([key]) => key === scope.dataset.docsTheme)?.[0] ?? "standard";
      scope.setAttribute("data-option-meowtail-density", presets[name].defaults.density);
    };
    applyDensity();
    const observer = new MutationObserver(applyDensity);
    observer.observe(scope, { attributes: true, attributeFilter: ["data-docs-theme"] });
    onCleanup(() => {
      observer.disconnect();
      scope.removeAttribute("data-docs-theme");
      delete scope.dataset.docsLiveTheme;
    });
  }
  onCleanup(installFocusModality(root.ownerDocument));
  if (scope.dataset.meowbookCapture === "true") {
    const scheme = matchMedia("(prefers-color-scheme: dark)");
    const update = () => {
      scope.dataset.meowcssColorScheme = scheme.matches ? "dark" : "light";
    };
    update();
    scheme.addEventListener("change", update);
    onCleanup(() => {
      scheme.removeEventListener("change", update);
      root.classList.remove("meowui-story");
      delete scope.dataset.meowcssColorScheme;
    });
    return defaultRuntime;
  }
  if (embedded) {
    scope.dataset.workshopEmbedded = "";
    if (isView()) scope.dataset.workshopView = "";
    onCleanup(() => {
      root.classList.remove("meowui-story");
      delete scope.dataset.workshopEmbedded;
      delete scope.dataset.workshopView;
    });
    return defaultRuntime;
  }
  const toolbar = document.createElement("nav");
  toolbar.className = "workshop-theme-controls";
  toolbar.setAttribute("aria-label", "Theme preview");
  const controls: { unmount(): void }[] = [];
  for (const [label, key, choices] of [
    [
      "Appearance",
      "meowcssColorScheme",
      [
        ["light", "Light"],
        ["dark", "Dark"],
        ["auto", "Follow system"],
      ],
    ],
  ] as const) {
    const field = document.createElement("label");
    field.textContent = label;
    let selected: string = choices[0][0];
    try {
      const saved = sessionStorage.getItem(`meowui-preview:${key}`);
      if (saved && choices.some(([value]) => value === saved)) selected = saved;
    } catch {
      // Storage can be unavailable in embedded or privacy-restricted previews.
    }
    scope.dataset[key] = selected;
    const onValueChange = (value: string | null) => {
      if (value === null) return;
      scope.dataset[key] = value;
      try {
        sessionStorage.setItem(`meowui-preview:${key}`, value);
      } catch {
        // The current canvas still switches even without persistent storage.
      }
    };
    controls.push(
      createWebRenderer(defaultRuntime).render(
        h(
          NativeSelect,
          { defaultValue: selected, onValueChange },
          ...choices.map(([value, text]) => h(NativeSelectOption, { value }, text)),
        ),
        field,
      ),
    );
    toolbar.append(field);
  }
  const themeField = document.createElement("label");
  themeField.textContent = "Theme";
  controls.push(
    createWebRenderer(defaultRuntime).render(
      h(
        NativeSelect,
        {
          defaultValue: themeKey,
          onValueChange: (value: string | null) => {
            if (value === null) return;
            try {
              sessionStorage.setItem("meowui-preview:theme", value);
            } catch {
              // The URL parameter below still carries the choice.
            }
            // Theme CSS is mounted once per canvas, so a new theme reloads it.
            const url = new URL(location.href);
            url.searchParams.set("theme", value);
            location.replace(url);
          },
        },
        ...galleryThemes.map(([value, text]) => h(NativeSelectOption, { value }, text)),
      ),
      themeField,
    ),
  );
  // Theme first: Appearance stays the last control before the story in the Tab order.
  toolbar.prepend(themeField);
  root.before(toolbar);
  onCleanup(() => {
    root.classList.remove("meowui-story");
    toolbar.remove();
    for (const control of controls) control.unmount();
    delete scope.dataset.meowcssColorScheme;
  });
  return defaultRuntime;
};
export default preview;
