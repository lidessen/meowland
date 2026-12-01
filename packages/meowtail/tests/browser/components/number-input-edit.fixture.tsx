import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { createAgentBridge } from "../../../src/agent";
import {
  NumberInput,
  NumberInputControl,
  createNumberInputController,
} from "../../../src/components/number-input";

const host = document.querySelector("#host")!;
const runtime = createRuntime();
const value = signal<number | null>(2);
const proposal = signal("");
const allow = signal(false);
const result = signal("");
const controller = createNumberInputController();
const bridge = createAgentBridge({ root: host });
createWebRenderer(runtime).render(
  <div>
    <NumberInput
      value={value}
      controller={controller}
      min={0}
      onValueChange={(next, details) => {
        proposal.value = `${details.source}:${next}`;
        if (!allow.value) details.cancel();
        else value.value = next;
      }}
    >
      <NumberInputControl aria-label="Controlled quantity" />
    </NumberInput>
    <button onClick={() => (result.value = String(controller.setValue(5)))}>Try controller</button>
    <button
      onClick={async () => {
        const target = bridge.query({ part: "number-input" })[0]!;
        try {
          await bridge.act({ targetRef: target.ref, type: "setValue", value: 6 });
          result.value = "accepted";
        } catch {
          result.value = "refused";
        }
      }}
    >
      Try agent
    </button>
    <button onClick={() => (allow.value = true)}>Allow changes</button>
    <output aria-label="Last proposal">{proposal}</output>
    <output aria-label="Write result">{result}</output>
  </div>,
  host,
);

const shadow = document.querySelector("#shadow")!.attachShadow({ mode: "open" });
const shadowContent = document.createElement("div");
shadow.append(shadowContent);
const local = createNumberInputController();
const readback = signal("");
createWebRenderer(runtime).render(
  <div>
    <form>
      <NumberInput name="quantity" defaultValue={2} controller={local}>
        <NumberInputControl aria-label="Shadow quantity" />
      </NumberInput>
      <button type="reset">Reset shadow form</button>
      <button type="button" onClick={() => (readback.value = String(local.getValue()))}>
        Read quantity
      </button>
    </form>
    <output aria-label="Shadow value">{readback}</output>
  </div>,
  shadowContent,
);
