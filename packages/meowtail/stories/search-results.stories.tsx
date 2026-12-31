import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { SearchResults } from "meowtail/content";
import { Specimen, Specimens } from "./specimen";

export const SearchResultsStory = defineStory({
  id: "search-block",
  title: "Search Results · Paths and matching lines",
  component: "SearchResults",
  group: "Content and inspection",
  groupOrder: 70,
  description:
    "Display host-provided paths or matches grouped by file, with the total and truncation state.",
  covers: ["SearchResults", "paths", "matches", "truncation", "empty results", "copy"],
  render: () => (
    <Specimens>
      <Specimen label="Matching lines">
        <SearchResults
          kind="matches"
          total={20}
          truncated
          maxLines={4}
          files={[
            {
              path: "src/theme.ts",
              matches: Array.from({ length: 10 }, (_, i) => ({
                lineNumber: i + 1,
                line: `export const token${i + 1} = ${i};`,
              })),
            },
            {
              path: "src/main.ts",
              matches: [{ lineNumber: 4, line: 'import { theme } from "./theme";' }],
            },
          ]}
        />
      </Specimen>
      <Specimen label="Paths">
        <SearchResults kind="paths" total={2} paths={["src/theme.ts", "src/main.ts"]} />
      </Specimen>
      <Specimen label="No results">
        <SearchResults kind="matches" total={0} files={[]} />
      </Specimen>
    </Specimens>
  ),
});
