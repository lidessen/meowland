import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { Field, FieldControl, FieldDescription, FieldError, FieldLabel, Textarea } from "meowtail";
import { Note, Specimen, Specimens } from "./specimen";

export const TextareaStory = defineStory({
  id: "textarea",
  title: "Textarea · Multiline input",
  component: "Textarea",
  group: "Forms and selection",
  groupOrder: 40,
  description: "A native multiline input for editable, invalid, read-only and disabled content.",
  covers: ["empty and controlled", "invalid", "long content", "readonly and disabled"],
  render: () => {
    const draft = signal("");
    return (
      <Specimens>
        <Specimen label="Editable draft" width="narrow">
          <Field>
            <FieldLabel>Notes</FieldLabel>
            <FieldDescription>Add details for the next reviewer.</FieldDescription>
            <FieldControl>
              <Textarea
                rows={4}
                value={draft}
                placeholder="Write a note"
                onValueChange={(value) => {
                  draft.value = value;
                }}
              />
            </FieldControl>
          </Field>
          <Note>Draft: {draft}</Note>
        </Specimen>
        <Specimen label="Invalid" width="narrow">
          <Field>
            <FieldLabel>Reason</FieldLabel>
            <FieldControl>
              <Textarea rows={3} />
            </FieldControl>
            <FieldError>Explain the requested change.</FieldError>
          </Field>
        </Specimen>
        <Specimen label="Read-only and disabled" width="narrow">
          <Field>
            <FieldLabel>Review record</FieldLabel>
            <FieldControl>
              <Textarea
                rows={3}
                readOnly
                defaultValue={
                  "Review the complete document, including the proposed delivery schedule and the notes " +
                  "from the previous discussion."
                }
              />
            </FieldControl>
          </Field>
          <Field>
            <FieldLabel>Unavailable draft</FieldLabel>
            <FieldControl>
              <Textarea rows={3} disabled defaultValue="Editing will be available later." />
            </FieldControl>
          </Field>
        </Specimen>
      </Specimens>
    );
  },
});
