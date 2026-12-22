import { canvas } from "meowbook/canvas";
import { h, type Child } from "meowjsx";
import {
  Link,
  Page,
  PageEyebrow,
  PageHeader,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  PageHeading,
  Section,
  SectionContent,
  SectionDescription,
  SectionHeader,
  SectionTitle,
  Stack,
} from "meowtail";
import { BLOCK_VIEWER } from "./block-pages";
import { CodeSample } from "./parts";

export const THEMES_PATH = "guides/themes";
export const THEMES_SUMMARY =
  "One block, painted by each Meowtail theme. The markup does not change; the theme supplies the values.";

/** The block every theme previews. It has fields, navigation, actions and status text. */
export const THEME_PREVIEW_BLOCK = "settings-01";

/** The themes the library ships, with what each one is for. */
export const THEME_GUIDES = [
  {
    id: "standard",
    title: "Standard",
    summary: "The default: neutral surfaces, one accent and the 36px control ladder.",
  },
  {
    id: "journal",
    title: "Journal",
    summary:
      "Blogs and long-form reading: warm paper and ink, Newsreader titles and an oxblood accent.",
  },
  {
    id: "meow",
    title: "Meow",
    summary: "The standard theme recolored after the Meowland mark: black ink and one red accent.",
  },
  {
    id: "ottr",
    title: "Ottr",
    summary: "A compact workbench: warm paper or charcoal, mint actions and quiet borders.",
  },
  {
    id: "doodle",
    title: "Doodle",
    summary: "An editorial paper-and-ink finish: rounded ink outlines and crisp offset shadows.",
  },
  {
    id: "pine",
    title: "Pine",
    summary: "Cool paper and deep pine green, with a terminal that stays dark in either scheme.",
  },
  {
    id: "iris",
    title: "Iris",
    summary:
      "A dense workbench for supervising agents: cool neutrals, pill controls, compact density.",
  },
] as const;

const INSTALL = `import { chatStyles, defineMeowtailTheme, ottrPreset } from "meowtail/theme";
import { createMeowtailTheme } from "meowtail/web";

// One theme per document: every theme shares one root name and one set of --ui-* variables.
// Add chatStyles only when the app renders chat components or the Assistant.
const theme = createMeowtailTheme({
  theme: defineMeowtailTheme({ preset: ottrPreset, families: [chatStyles] }),
});`;

/** The scenes in the playground that compare themes. */
export const THEME_SCENES = [
  ["theme-workbench", "Theme Workbench", "A form and metric cards in each theme."],
  ["developer-terminal-theme", "Developer Terminal", "Install and run receipts."],
  ["theme-density", "Theme Density", "Comfortable and compact regions side by side."],
] as const;

/** The address of the block's canvas in a given theme. */
export function themeFrameSource(theme: string, story = `block-${THEME_PREVIEW_BLOCK}`): string {
  return canvas.url("/playground/canvas.html", { story, view: true, theme });
}

/** The Themes guide: the same block, previewed in every theme. */
export function ThemesPage(): Child {
  return (
    <Page className="docs-reference-page" width="full">
      <PageHeading>
        <PageEyebrow>Guide</PageEyebrow>
        <PageHeader>
          <PageHeaderCopy>
            <PageHeaderTitle>Themes</PageHeaderTitle>
            <PageHeaderDescription>{THEMES_SUMMARY}</PageHeaderDescription>
          </PageHeaderCopy>
        </PageHeader>
      </PageHeading>
      <Stack gap="panel">
        <Section titled id="use-a-theme">
          <SectionHeader>
            <SectionTitle>Use a theme</SectionTitle>
            <SectionDescription>
              Install a theme once on the runtime that renders. Components, markup and heading
              structure stay the same; switching themes changes only the values.
            </SectionDescription>
          </SectionHeader>
          <SectionContent>
            <CodeSample source={INSTALL} file="theme.ts" />
          </SectionContent>
        </Section>
        {THEME_GUIDES.map((theme) => (
          <Section titled id={theme.id}>
            <SectionHeader>
              <SectionTitle>{theme.title}</SectionTitle>
              <SectionDescription>{theme.summary}</SectionDescription>
            </SectionHeader>
            <SectionContent>
              <div className="docs-theme-preview">
                <iframe
                  className="docs-block-frame docs-theme-frame"
                  src={themeFrameSource(theme.id)}
                  title={`${theme.title} theme preview`}
                  loading="lazy"
                />
              </div>
            </SectionContent>
          </Section>
        ))}
        <Section titled id="more-scenes">
          <SectionHeader>
            <SectionTitle>More scenes</SectionTitle>
            <SectionDescription>
              These scenes in the playground switch between themes with its Theme menu.
            </SectionDescription>
          </SectionHeader>
          <SectionContent>
            <ul className="docs-theme-scenes">
              {THEME_SCENES.map(([story, title, note]) => (
                <li>
                  <Link href={`/playground/?story=${story}`}>{title}</Link>
                  {` · ${note}`}
                </li>
              ))}
            </ul>
          </SectionContent>
        </Section>
      </Stack>
      <script dangerouslySetInnerHTML={{ __html: BLOCK_VIEWER }} />
    </Page>
  );
}

/** The Markdown copy of the Themes guide. */
export function themesMarkdown(): string {
  return [
    "# Themes",
    "",
    THEMES_SUMMARY,
    "",
    "## Use a theme",
    "",
    "Install a theme once on the runtime that renders. Components, markup and heading structure stay the same.",
    "",
    "```ts",
    INSTALL,
    "```",
    "",
    ...THEME_GUIDES.flatMap((theme) => [
      `## ${theme.title}`,
      "",
      theme.summary,
      "",
      `[Preview ${THEME_PREVIEW_BLOCK} in ${theme.title}](${themeFrameSource(theme.id)})`,
      "",
    ]),
    "## More scenes",
    "",
    ...THEME_SCENES.map(
      ([story, title, note]) => `- [${title}](/playground/?story=${story}): ${note}`,
    ),
    "",
  ].join("\n");
}
