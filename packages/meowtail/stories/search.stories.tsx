import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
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

const samples = [
  ["Component usage guide", "12 basic components · local sample"],
  ["Theme design notes", "Meowtail light and dark appearance · local sample"],
  ["Icon catalog", "32 functional glyphs · local sample"],
] as const;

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
  render: () => {
    const query = signal("");
    const matches = derived(() => {
      const text = query.value.trim().toLocaleLowerCase();
      return samples.filter(([title]) => title.toLocaleLowerCase().includes(text));
    });
    return (
      <div className="workshop-stack workshop-constrained">
        <Field>
          <FieldLabel>Search in the current project</FieldLabel>
          <FieldDescription>
            Try searching for theme or component. Results come only from the three local items
            below.
          </FieldDescription>
          <FieldControl>
            <SearchInput
              id="sample-search"
              name="query"
              value={query}
              onValueChange={(value) => (query.value = value)}
              placeholder="Enter a word from the title…"
            />
          </FieldControl>
        </Field>
        <section aria-label="Search results" className="workshop-search-results">
          {samples.map((sample) => {
            const [title, detail] = sample;
            return (
              <article
                data-search-title={title}
                hidden={derived(() => !matches.value.includes(sample))}
              >
                <h3>{title}</h3>
                <p>{detail}</p>
              </article>
            );
          })}
          <p data-search-empty hidden={derived(() => matches.value.length !== 0)}>
            No matching titles; try a shorter word.
          </p>
        </section>
        <Note role="status" data-search-count>
          {derived(() => {
            const count = matches.value.length;
            return `${count} local result${count === 1 ? "" : "s"}`;
          })}
        </Note>
        <section className="workshop-stack" aria-label="Other search states">
          <Field>
            <FieldLabel>Scope locked</FieldLabel>
            <FieldDescription>Read-only text can still be selected and copied.</FieldDescription>
            <FieldControl>
              <SearchInput id="locked-query" value="packages/meowtail" readOnly />
            </FieldControl>
          </Field>
          <Field>
            <FieldLabel>Waiting for index</FieldLabel>
            <FieldControl>
              <SearchInput
                id="pending-query"
                placeholder="Search becomes available after indexing"
                disabled
              />
            </FieldControl>
          </Field>
          <Field>
            <FieldLabel>Query format</FieldLabel>
            <FieldControl>
              <SearchInput id="invalid-query" value="type:" />
            </FieldControl>
            <FieldError>
              This sample accepts title text only; remove the filter expression.
            </FieldError>
          </Field>
        </section>
      </div>
    );
  },
});
