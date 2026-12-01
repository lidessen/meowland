import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Input, createInputController } from "../../../src/components/input";

const current = signal("Initial");
const shouldCancel = signal(false);
const email = createInputController();
const reported = signal("");
createWebRenderer(createRuntime()).render(
  <form
    onReset={(event: Event) => {
      if (shouldCancel.value) event.preventDefault();
    }}
  >
    <Input aria-label="Controlled" value={current} />
    <Input aria-label="Uncontrolled" defaultValue="Draft" />
    <Input
      name="recipients"
      aria-label="Recipients"
      type="email"
      multiple
      defaultValue=" first@example.com , second@example.com "
      controller={email}
      onValueChange={(next, details) => {
        reported.value = next;
        if (next === "blocked@example.com") details.cancel();
      }}
    />
    <output aria-label="Reported recipients">{reported}</output>
    <button type="button" onClick={() => email.setValue(" a@exam\nple.com ,\t b@example.com ")}>
      Set recipients
    </button>
    <button type="button" onClick={() => email.setValue(" blocked@example.com ")}>
      Set blocked recipient
    </button>
    <button
      type="button"
      onClick={(event: MouseEvent) => {
        const form = (event.currentTarget as HTMLButtonElement).form!;
        reported.value = `${email.getValue()} | ${new FormData(form).get("recipients")}`;
      }}
    >
      Read recipients
    </button>
    <button
      type="button"
      onClick={() => {
        current.value = "Up\r\ndated";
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
