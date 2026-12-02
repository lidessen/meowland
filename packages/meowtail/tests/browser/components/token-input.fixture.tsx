import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { createAgentBridge } from "../../../src/agent";
import { createTokenInputController, TokenInput } from "../../../src/components/token-input";

const value = signal<readonly string[]>(["red", "blue"]);
const details = signal("");
const controllerResult = signal("");
const readOnly = signal(false);
const disabled = signal(false);
const controller = createTokenInputController();
let pending: readonly string[] | undefined;
const shell = document.getElementById("host")!;
const host = shell.hasAttribute("data-shadow") ? document.createElement("div") : shell;
if (host !== shell) shell.attachShadow({ mode: "open" }).append(host);
const bridge = createAgentBridge({ root: host });

createWebRenderer(createRuntime()).render(
  <div>
    <form id="token-form" />
    <TokenInput
      aria-label="Controlled tokens"
      form="token-form"
      name="controlled"
      value={value}
      dir="rtl"
      resolveValue={(text) => {
        if (text === "unresolved") return undefined;
        if (text === "Grace") return "grace-id";
        return text;
      }}
      onValueChange={(next, change) => {
        details.value = `${change.reason}:${change.source}:${next.join(",")}`;
        if (next.includes("veto")) change.cancel();
        else pending = next;
      }}
    />
    <fieldset disabled={disabled}>
      <TokenInput
        aria-label="Local tokens"
        form="token-form"
        name="local"
        required
        defaultValue={["seed"]}
        readOnly={readOnly}
        controller={controller}
      />
    </fieldset>
    <button
      onClick={() => {
        if (pending) value.value = pending;
        pending = undefined;
      }}
    >
      Apply proposal
    </button>
    <button onClick={() => (readOnly.value = !readOnly.value)}>Toggle read-only</button>
    <button onClick={() => (disabled.value = !disabled.value)}>Toggle fieldset</button>
    <button onClick={() => (controllerResult.value = String(controller.clear()))}>
      Clear local
    </button>
    <button type="reset" form="token-form">
      Reset form
    </button>
    <button
      onClick={async () => {
        const target = bridge.query({ label: "Controlled tokens" })[0];
        if (!target) throw new Error("Missing TokenInput agent target");
        await bridge.act({ targetRef: target.ref, type: "add", value: "Grace" });
      }}
    >
      Add through bridge
    </button>
    <output aria-label="Change details">{details}</output>
    <output aria-label="Controller result">{controllerResult}</output>
  </div>,
  host,
);
