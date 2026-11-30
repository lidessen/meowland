import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  Fieldset,
  FieldsetContent,
  FieldsetDescription,
  FieldsetLegend,
  Input,
  Textarea,
} from "meowtail";

export const InputStatesStory = defineStory({
  id: "input-states",
  title: "Input · Read-only, errors and long content",
  group: "Forms and selection",
  groupOrder: 40,
  component: "Input",
  variant: "Read-only and long content",
  description:
    "Read-only content can still be selected and copied; disabled content cannot be edited. Explicit errors, composed fields and long content keep a clear association.",
  covers: [
    "Input text/email/password/search",
    "readonly/disabled/invalid",
    "Textarea readonly/disabled/long",
    "Field explicit invalid",
    "Field multiple controls explicit association",
  ],
  render: () => (
    <div className="workshop-composition-columns">
      <section className="workshop-stack">
        <Field>
          <FieldLabel>Project path (read-only)</FieldLabel>
          <FieldDescription>
            Can be selected and copied; it cannot be changed here.
          </FieldDescription>
          <FieldControl>
            <Input
              id="readonly-path"
              readOnly
              value="/workspace/meowland/packages/meowtail/components/long-project-reference"
            />
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Search files</FieldLabel>
          <FieldControl>
            <Input id="search-files" type="search" placeholder="Enter a file name…" />
          </FieldControl>
        </Field>
        <Field invalid>
          <FieldLabel>Notification email</FieldLabel>
          <FieldControl>
            <Input id="invalid-email" type="email" defaultValue="meow@" />
          </FieldControl>
          <FieldError>Enter a complete email address.</FieldError>
        </Field>
        <Field>
          <FieldLabel>Access passphrase (disabled)</FieldLabel>
          <FieldControl>
            <Input id="disabled-password" type="password" value="demo-only" disabled />
          </FieldControl>
        </Field>
        <Fieldset>
          <FieldsetLegend>Check range</FieldsetLegend>
          <FieldsetDescription id="range-description">
            For composed fields, the caller associates the label and description separately.
          </FieldsetDescription>
          <FieldsetContent>
            <div className="workshop-foundation-range">
              <label>
                From{" "}
                <Input
                  aria-label="Start line"
                  aria-describedby="range-description"
                  type="number"
                  defaultValue="1"
                  min="1"
                />
              </label>
              <label>
                To{" "}
                <Input
                  aria-label="End line"
                  aria-describedby="range-description"
                  type="number"
                  defaultValue="80"
                  min="1"
                />
              </label>
            </div>
          </FieldsetContent>
        </Fieldset>
      </section>
      <section className="workshop-stack">
        <Field>
          <FieldLabel>Delivery notes (editable)</FieldLabel>
          <FieldControl>
            <Textarea id="long-notes" rows={6}>
              First, confirm every component stays readable on narrow screens. Second, keep user
              input while switching themes. Third, open a dialog with the keyboard, cancel it and
              return. Long content should wrap naturally; never drop the evidence for checks to keep
              the screen tidy.
            </Textarea>
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Last check record (read-only)</FieldLabel>
          <FieldControl>
            <Textarea id="readonly-notes" rows={3} readonly>
              The record is kept for checking. Read-only does not mean inaccessible.
            </Textarea>
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Waiting for the connection to return</FieldLabel>
          <FieldControl>
            <Textarea id="disabled-notes" rows={3} disabled>
              Continue editing once the connection returns.
            </Textarea>
          </FieldControl>
        </Field>
      </section>
    </div>
  ),
});
