import { Stage } from "meowbook/stage";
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
  const source = canvas.url("/playground/canvas.html", {
    story,
    embedded: true,
    theme,
    liveTheme: true,
    fit: true,
  });
  const standalone = canvas.url("/playground/canvas.html", {
    story,
    embedded: false,
    theme: typeof props.theme === "string" ? theme : undefined,
  });
  return h(Stage, {
    id: story,
    title,
    source,
    standalone,
    theme: typeof props.theme === "string" ? theme : "site",
    height: 560,
    autoHeight: true,
    themeAttribute: "data-docs-theme",
    defer: true,
  });
}
