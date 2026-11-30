import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Field, FieldControl, FieldLabel } from "../../../src/components/field";
import { Textarea, createTextareaController } from "../../../src/components/textarea";

const controlled = signal("Initial");
const cancelReset = signal(false);
const locked = createTextareaController();
const lockResult = signal("Not attempted");
createWebRenderer(createRuntime()).render(
  <div>
    <form
      id="external"
      onReset={(event: Event) => {
        if (cancelReset.value) event.preventDefault();
      }}
    >
      <button type="reset">Reset</button>
      <button
        type="button"
        onClick={() => {
          cancelReset.value = true;
        }}
      >
        Cancel resets
      </button>
      <button
        type="button"
        onClick={() => {
          controlled.value = "Accepted";
        }}
      >
        Accept controlled
      </button>
    </form>
    <Field>
      <FieldLabel>Notes</FieldLabel>
      <FieldControl>
        <Textarea form="external" name="notes" rows={4} defaultValue={"\nDraft"} />
      </FieldControl>
    </Field>
    <fieldset disabled>
      <Textarea aria-label="Locked" defaultValue="Locked draft" controller={locked} />
    </fieldset>
    <button
      type="button"
      onClick={() => {
        lockResult.value = String(locked.setValue("Blocked"));
      }}
    >
      Try locked edit
    </button>
    <output>{lockResult}</output>
    <Textarea
      form="external"
      name="controlled"
      aria-label="Controlled"
      value={controlled}
      onValueChange={() => {}}
    />
  </div>,
  document.querySelector("#host")!,
);
