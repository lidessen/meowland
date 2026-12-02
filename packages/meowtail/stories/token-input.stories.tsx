import { h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  ActionRow,
  Button,
  Field,
  FieldControl,
  FieldError,
  FieldLabel,
  Stack,
  TokenInput,
} from "meowtail";
import { Measure, Note, Specimen, Specimens } from "./specimen";

const people = new Map([
  ["ada", "Ada Lovelace"],
  ["grace", "Grace Hopper"],
  ["alan", "Alan Turing"],
]);

export const TokenInputStory = defineStory({
  id: "token-field",
  title: "Token Input · Several values while typing",
  group: "Forms and selection",
  groupOrder: 40,
  component: "TokenInput",
  description:
    "Enter adds the draft as a token, a comma ends one as it is typed, and Backspace steps back into the tokens. The host resolves each entry, rejects duplicates and owns the list.",
  covers: ["TokenInput add", "TokenInput remove", "TokenInput invalid", "TokenInput form"],
  render: () => {
    const recipients = signal<readonly string[]>(["ada"]);
    const recipientItems = mapSignal(recipients, (values) =>
      values.map((value) => ({
        value,
        label: people.get(value) ?? value,
        invalid: !people.has(value),
      })),
    );
    const message = signal("");
    const submitted = signal("");
    const labels = signal<readonly string[]>(["design", "review"]);
    return (
      <Specimens>
        <Specimen
          label="Resolved recipients"
          note="Try “grace”, “alan”, an unknown name or a duplicate."
        >
          <Measure width="narrow">
            <form
              onSubmit={(event: SubmitEvent) => {
                event.preventDefault();
                const data = new FormData(event.currentTarget as HTMLFormElement);
                submitted.value = `Submitted ${data.getAll("to").join(", ")}.`;
              }}
            >
              <Stack>
                <Field>
                  <FieldLabel>To</FieldLabel>
                  <FieldControl>
                    <TokenInput
                      name="to"
                      required
                      placeholder="Add a person"
                      value={recipients}
                      items={recipientItems}
                      resolveValue={(text, selection) => {
                        const value = text.toLowerCase();
                        if (selection.includes(value)) {
                          message.value = `${text} is already added.`;
                          return undefined;
                        }
                        return value;
                      }}
                      onValueChange={(values) => {
                        recipients.value = values;
                        const unknown = values.find((value) => !people.has(value));
                        message.value =
                          unknown === undefined ? "" : `${unknown} is not in this workspace.`;
                      }}
                    />
                  </FieldControl>
                  <FieldError>{message}</FieldError>
                </Field>
                <ActionRow>
                  <Button type="submit">Send</Button>
                </ActionRow>
                <Note role="status">{submitted}</Note>
              </Stack>
            </form>
          </Measure>
        </Specimen>
        <Specimen label="Free labels">
          <Measure width="narrow">
            <Field>
              <FieldLabel>Labels</FieldLabel>
              <FieldControl>
                <TokenInput value={labels} onValueChange={(values) => (labels.value = values)} />
              </FieldControl>
            </Field>
            <Note>{mapSignal(labels, (items) => `${items.length} labels.`)}</Note>
          </Measure>
        </Specimen>
        <Specimen label="Disabled">
          <Measure width="narrow">
            <Field>
              <FieldLabel>Watchers</FieldLabel>
              <FieldControl>
                <TokenInput
                  defaultValue={["ada"]}
                  items={[{ value: "ada", label: "Ada Lovelace" }]}
                  disabled
                />
              </FieldControl>
            </Field>
          </Measure>
        </Specimen>
      </Specimens>
    );
  },
});
