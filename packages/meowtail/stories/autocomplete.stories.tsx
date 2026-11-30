import { h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Autocomplete,
  AutocompleteInput,
  AutocompleteContent,
  AutocompleteList,
  AutocompleteStatus,
  AutocompleteEmpty,
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
  type AutocompleteItemData,
} from "meowtail";
import { Measure, Note, Specimen, Specimens } from "./specimen";

const paths: readonly AutocompleteItemData[] = [
  { value: "src/components/", description: "Directory" },
  { value: "src/components/button.tsx", description: "TypeScript" },
  { value: "src/components/autocomplete.tsx", description: "TypeScript" },
  { value: "src/theme/tokens.ts", description: "TypeScript" },
  { value: "stories/specimen.tsx", description: "TypeScript" },
  { value: "README.md", description: "Markdown" },
];

const variables = ["API_URL", "API_TOKEN", "LOG_LEVEL", "PORT", "WORKSPACE_ROOT"];

export const AutocompleteStory = defineStory({
  id: "autocomplete",
  title: "Autocomplete · Suggestions for free text",
  group: "Forms and selection",
  groupOrder: 40,
  component: "Autocomplete",
  description:
    "A text field that offers host suggestions without constraining the text: arrow keys move through them, Enter accepts one, and any other text stays valid. The host filters and loads suggestions.",
  covers: ["Autocomplete suggestions", "Autocomplete loading", "Autocomplete empty", "free text"],
  render: () => {
    const path = signal("");
    const accepted = signal("");
    const pathSuggestions = mapSignal(path, (text) =>
      text.trim() === ""
        ? []
        : paths.filter((item) => item.value.toLowerCase().includes(text.trim().toLowerCase())),
    );

    const variable = signal("");
    const loading = signal(false);
    const found = signal<readonly AutocompleteItemData[]>([]);
    let timer: ReturnType<typeof setTimeout> | undefined;

    return (
      <Specimens>
        <Specimen label="Host-filtered suggestions" note="Type “src” or “ts”.">
          <Measure width="narrow">
            <Field>
              <FieldLabel>Path</FieldLabel>
              <FieldDescription>Any path is valid; suggestions are a shortcut.</FieldDescription>
              <FieldControl>
                <Autocomplete
                  name="path"
                  placeholder="src/…"
                  value={path}
                  onValueChange={(next, details) => {
                    path.value = next;
                    if (details.reason === "item-press") accepted.value = next;
                  }}
                  items={pathSuggestions}
                >
                  <AutocompleteInput />
                  <AutocompleteContent>
                    <AutocompleteList />
                  </AutocompleteContent>
                </Autocomplete>
              </FieldControl>
            </Field>
            <Note role="status">
              {mapSignal(accepted, (value) => (value ? `Accepted ${value}.` : "Nothing accepted."))}
            </Note>
          </Measure>
        </Specimen>
        <Specimen label="Loaded suggestions" note="The host looks names up after a short delay.">
          <Measure width="narrow">
            <Field>
              <FieldLabel>Environment variable</FieldLabel>
              <FieldControl>
                <Autocomplete
                  value={variable}
                  onValueChange={(next) => {
                    variable.value = next;
                    loading.value = true;
                    clearTimeout(timer);
                    timer = setTimeout(() => {
                      const query = next.trim().toUpperCase();
                      found.value = query
                        ? variables
                            .filter((name) => name.includes(query))
                            .map((name) => ({ value: name }))
                        : [];
                      loading.value = false;
                    }, 400);
                  }}
                  items={found}
                  loading={loading}
                >
                  <AutocompleteInput />
                  <AutocompleteContent>
                    <AutocompleteList />
                    <AutocompleteStatus />
                    <AutocompleteEmpty>No matching variables</AutocompleteEmpty>
                  </AutocompleteContent>
                </Autocomplete>
              </FieldControl>
            </Field>
          </Measure>
        </Specimen>
        <Specimen label="Disabled">
          <Measure width="narrow">
            <Field>
              <FieldLabel>Locked path</FieldLabel>
              <FieldControl>
                <Autocomplete defaultValue="src/" items={[]} disabled>
                  <AutocompleteInput />
                  <AutocompleteContent>
                    <AutocompleteList />
                  </AutocompleteContent>
                </Autocomplete>
              </FieldControl>
            </Field>
          </Measure>
        </Specimen>
      </Specimens>
    );
  },
});
