import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  SearchInput,
} from "meowtail";
import { Note } from "./specimen";

export const SearchStory = defineStory({
  id: "search-input",
  title: "Search Input · Recognition, filtering, and returning",
  group: "Forms and selection",
  groupOrder: 40,
  component: "SearchInput",
  variant: "Filtering and returning",
  description:
    "The shared search input's icon, focus, and form semantics. Search the local samples below; clearing the query restores all results. No service is accessed.",
  covers: ["SearchInput", "Field", "filter", "disabled", "readonly", "invalid", "native search"],
  render: () => (
    <div className="workshop-stack workshop-constrained">
      <Field>
        <FieldLabel>Search in the current project</FieldLabel>
        <FieldDescription>
          Try searching for theme or component. Results come only from the three local items below.
        </FieldDescription>
        <FieldControl>
          <SearchInput
            id="sample-search"
            name="query"
            label="Search in the current project"
            placeholder="Enter a word from the title…"
          />
        </FieldControl>
      </Field>
      <section aria-label="Search results" className="workshop-search-results">
        {[
          ["Component usage guide", "12 basic components · local sample"],
          ["Theme design notes", "Meowtail light and dark appearance · local sample"],
          ["Icon catalog", "32 functional glyphs · local sample"],
        ].map(([title, detail]) => (
          <article data-search-title={title}>
            <h3>{title}</h3>
            <p>{detail}</p>
          </article>
        ))}
        <p data-search-empty hidden>
          No matching titles; try a shorter word.
        </p>
      </section>
      <Note role="status" data-search-count>
        3 local results
      </Note>
      <section className="workshop-stack" aria-label="Other search states">
        <Field>
          <FieldLabel>Scope locked</FieldLabel>
          <FieldDescription>Read-only text can still be selected and copied.</FieldDescription>
          <FieldControl>
            <SearchInput
              id="locked-query"
              label="Scope locked"
              value="packages/meowtail"
              readOnly
            />
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Waiting for index</FieldLabel>
          <FieldControl>
            <SearchInput
              id="pending-query"
              label="Waiting for index"
              placeholder="Search becomes available after indexing"
              disabled
            />
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Query format</FieldLabel>
          <FieldControl>
            <SearchInput id="invalid-query" label="Query format" value="type:" />
          </FieldControl>
          <FieldError>
            This sample accepts title text only; remove the filter expression.
          </FieldError>
        </Field>
      </section>
    </div>
  ),
  setup({ root, report, onCleanup }) {
    const input = root.querySelector<HTMLInputElement>("#sample-search")!;
    const rows = [...root.querySelectorAll<HTMLElement>("[data-search-title]")];
    const update = () => {
      const query = input.value.trim().toLocaleLowerCase();
      for (const row of rows)
        row.hidden = !row.dataset.searchTitle!.toLocaleLowerCase().includes(query);
      const count = rows.filter((row) => !row.hidden).length;
      root.querySelector<HTMLElement>("[data-search-empty]")!.hidden = count !== 0;
      root.querySelector<HTMLElement>("[data-search-count]")!.textContent =
        `${count} local result${count === 1 ? "" : "s"}`;
      report(`Local filter: ${count} result${count === 1 ? "" : "s"}`);
    };
    input.addEventListener("input", update);
    onCleanup(() => input.removeEventListener("input", update));
  },
});
