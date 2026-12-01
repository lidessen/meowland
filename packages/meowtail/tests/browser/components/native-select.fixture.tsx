import { createRuntime, h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { createAgentBridge } from "../../../src/agent";
import {
  NativeSelect,
  NativeSelectOption,
  createNativeSelectController,
} from "../../../src/components/native-select";

const owner = signal<string | null>("review");
const options = signal<readonly string[]>([]);
const readOnly = signal(false);
const changes = signal("");
const selected = createNativeSelectController();
const multiple = createNativeSelectController();
const attempts = signal("");
const host = document.querySelector<HTMLElement>("#host")!;
const bridge = createAgentBridge({
  root: host,
  authorize: ({ target, action }) =>
    target.label === "Controlled choice" && action.value === "review",
});

createWebRenderer(createRuntime()).render(
  <div>
    <form id="choices">
      <button type="reset">Reset choices</button>
    </form>
    <NativeSelect
      form="choices"
      name="choice"
      required
      readOnly={readOnly}
      aria-label="Controlled choice"
      value={owner}
      controller={selected}
      onValueChange={(next, change) => {
        changes.value = `${change.reason}:${change.source}`;
        if (next === "refused") change.cancel();
        else owner.value = next;
      }}
    >
      <NativeSelectOption value="">Empty value</NativeSelectOption>
      <optgroup label="Available">
        {mapSignal(options, (items) =>
          items.map((item) => <NativeSelectOption value={item}>{item}</NativeSelectOption>),
        )}
      </optgroup>
      <optgroup label="Unavailable" disabled>
        <NativeSelectOption value="disabled">Disabled choice</NativeSelectOption>
      </optgroup>
      <NativeSelectOption value="refused">Refused choice</NativeSelectOption>
    </NativeSelect>
    <NativeSelect
      aria-label="Multiple choices"
      form="choices"
      name="multiple"
      multiple
      size={2}
      readOnly={readOnly}
      defaultValue={["second"]}
      controller={multiple}
    >
      <NativeSelectOption value="first">First</NativeSelectOption>
      <NativeSelectOption value="second">Second</NativeSelectOption>
      <NativeSelectOption value="third">Third</NativeSelectOption>
    </NativeSelect>
    <NativeSelect aria-label="Browser default choice" readOnly={readOnly}>
      <NativeSelectOption value="one">One</NativeSelectOption>
      <NativeSelectOption value="two">Two</NativeSelectOption>
    </NativeSelect>
    <button type="button" onClick={() => (readOnly.value = !readOnly.value)}>
      Toggle read-only choices
    </button>
    <button
      type="button"
      onClick={() => {
        options.value = ["draft", "review"];
      }}
    >
      Load options
    </button>
    <button
      type="button"
      onClick={() => {
        options.value = ["review", "draft"];
      }}
    >
      Replace options
    </button>
    <button
      type="button"
      onClick={() => {
        options.value = [];
      }}
    >
      Remove options
    </button>
    <button
      type="button"
      onClick={() => {
        attempts.value = String(selected.setValue("disabled"));
      }}
    >
      Try disabled choice
    </button>
    <button
      type="button"
      onClick={() => {
        attempts.value = String(multiple.setValue(["third", "first"]));
      }}
    >
      Select multiple imperatively
    </button>
    <button
      type="button"
      onClick={() => {
        attempts.value = String(selected.clear());
      }}
    >
      Clear controlled choice
    </button>
    <button type="button" onClick={() => (owner.value = null)}>
      Clear choice from host
    </button>
    <button
      type="button"
      onClick={() => {
        const target = bridge.query({ part: "native-select", label: "Controlled choice" })[0]!;
        void bridge.act({ targetRef: target.ref, type: "setValue", value: "review" }).then(
          () => (attempts.value = "Accepted"),
          () => (attempts.value = "Refused"),
        );
      }}
    >
      Set through bridge
    </button>
    <output aria-label="Change details">{changes}</output>
    <output aria-label="Controller attempt">{attempts}</output>
  </div>,
  host,
);
