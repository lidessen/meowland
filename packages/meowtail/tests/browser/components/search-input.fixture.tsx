import { createRuntime, h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { createAgentBridge } from "../../../src/agent";
import { createSearchInputController, SearchInput } from "../../../src/components/search-input";

const owner = signal("origin");
const entries = signal<readonly string[]>([]);
const disabled = signal(false);
const controller = createSearchInputController();
const controllerResult = signal("");
const host = document.getElementById("host")!;
const bridge = createAgentBridge({ root: host });

createWebRenderer(createRuntime()).render(
  <div>
    <form id="search-form" />
    <SearchInput
      aria-label="Controlled search"
      value={owner}
      onValueChange={(value, change) => {
        entries.value = [...entries.value, `${change.source}:${value}`];
        if (value === "blocked") change.cancel();
        else owner.value = value;
      }}
    />
    <button onClick={() => (owner.value = "external")}>Update owner</button>
    <button
      onClick={async () => {
        const target = bridge.query({
          part: "search-input-control",
          label: "Controlled search",
        })[0];
        if (!target) throw new Error("Missing mounted search control");
        await bridge.act({ targetRef: target.ref, type: "setValue", value: "agent\nquery" });
      }}
    >
      Set by agent
    </button>
    <fieldset disabled={disabled}>
      <SearchInput
        aria-label="External search"
        form="search-form"
        name="scope"
        required
        defaultValue="initial"
        controller={controller}
      />
    </fieldset>
    <button form="search-form" type="reset">
      Reset external search
    </button>
    <button onClick={() => (disabled.value = !disabled.value)}>Toggle fieldset</button>
    <button onClick={() => (controllerResult.value = String(controller.clear()))}>
      Clear external search
    </button>
    <button onClick={() => (controllerResult.value = controller.getValue())}>
      Read external search
    </button>
    <output aria-label="Search changes">{derived(() => entries.value.join("|"))}</output>
    <output aria-label="Controller result">{controllerResult}</output>
  </div>,
  host,
);
