import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Input } from "../../../src/components/input";

const current = signal("Initial");
const shouldCancel = signal(false);
createWebRenderer(createRuntime()).render(
  <form
    onReset={(event: Event) => {
      if (shouldCancel.value) event.preventDefault();
    }}
  >
    <Input aria-label="Controlled" value={current} />
    <Input aria-label="Uncontrolled" defaultValue="Draft" />
    <button
      type="button"
      onClick={() => {
        current.value = "Updated";
      }}
    >
      Update
    </button>
    <button
      type="button"
      onClick={() => {
        shouldCancel.value = true;
      }}
    >
      Cancel future resets
    </button>
    <button type="reset">Reset</button>
  </form>,
  document.querySelector("#host")!,
);
