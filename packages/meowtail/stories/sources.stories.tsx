import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Sources } from "meowtail/content";
import { Specimen, Specimens } from "./specimen";

export const SourcesListStory = defineStory({
  id: "web-block",
  title: "Sources · Answers and sources",
  component: "Sources",
  group: "Content and inspection",
  groupOrder: 70,
  description: "Show a host-provided answer with sources, or the status of a fetched page.",
  covers: ["Sources", "search sources", "fetch status", "truncation", "empty results"],
  render: () => (
    <Specimens>
      <Specimen label="Search result">
        <Sources
          answer="These sources describe the example topic."
          truncated
          items={[
            {
              url: "https://example.com/guide",
              title: "Example guide",
              description:
                "A longer source excerpt gives the reader context before opening the page.",
              publishedAt: "November 2026",
            },
            { url: "https://example.org/reference", title: "Reference" },
          ]}
        />
      </Specimen>
      <Specimen label="Fetched page">
        <Sources
          items={[{ url: "https://example.com/article", statusCode: 200, contentTruncated: true }]}
        />
      </Specimen>
      <Specimen label="No results">
        <Sources items={[]} />
      </Specimen>
    </Specimens>
  ),
});
