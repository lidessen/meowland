import { canvas } from "meowbook/canvas";
import { h, type Child, type Props } from "meowjsx";

/**
 * The live example of one story, usable inside an MDX content page.
 * The canvas is served from the site root, so the path does not depend on the
 * depth of the page that embeds it.
 */
export function StoryCanvas(props: Props): Child {
  const story = typeof props.story === "string" ? props.story : "";
  const title = typeof props.title === "string" ? props.title : story;
  const theme = typeof props.theme === "string" ? props.theme : "standard";
  if (!story) {
    return h("p", { className: "docs-note" }, "A story canvas needs a story id.");
  }
  return h(
    "div",
    { className: "docs-preview" },
    h("iframe", {
      className: "docs-preview-frame docs-preview-frame-tall",
      src: canvas.url("/playground/canvas.html", {
        story,
        embedded: true,
        theme,
        liveTheme: true,
        fit: true,
      }),
      loading: "lazy",
      title,
      // A preview that names its theme keeps it when the reader picks another one.
      "data-docs-fixed-theme": typeof props.theme === "string" ? "" : undefined,
    }),
  );
}
