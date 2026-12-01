import { expect, test } from "bun:test";
import { h } from "meowjsx";
import {
  Autocomplete,
  AutocompleteInput,
  Combobox,
  ComboboxInput,
  createAutocompleteController,
  createComboboxController,
} from "../../../src/index";
import { mountComponent } from "./mount";

function mountSuggestion(name: "Autocomplete" | "Combobox") {
  const changes: string[] = [];
  const changed = (value: string) => changes.push(value);
  const items = [{ value: "Initial" }, { value: "Previous choice" }];
  const autocomplete = createAutocompleteController();
  const combobox = createComboboxController();
  const controller = name === "Autocomplete" ? autocomplete : combobox;
  const view = mountComponent(
    <form>
      {name === "Autocomplete" ? (
        <Autocomplete
          name="choice"
          defaultValue="Initial"
          items={items}
          controller={autocomplete}
          onValueChange={changed}
        >
          <AutocompleteInput />
        </Autocomplete>
      ) : (
        <Combobox
          name="choice"
          defaultValue="Initial"
          items={items}
          controller={combobox}
          onInputValueChange={changed}
        >
          <ComboboxInput />
        </Combobox>
      )}
    </form>,
  );
  const form = view.host.querySelector("form")!;
  const input = form.querySelector<HTMLInputElement>('[role="combobox"]')!;
  const native = form.querySelector("select");
  const win = input.ownerDocument.defaultView!;
  const type = (value: string, inputType: string, isComposing = false) => {
    input.value = value;
    input.dispatchEvent(new win.InputEvent("input", { bubbles: true, inputType, isComposing }));
  };
  return {
    ...view,
    form,
    input,
    native,
    changes,
    controller,
    selection: () => new win.FormData(form).get("choice"),
    reset() {
      // Happy DOM applies the native default before dispatching the cancelable event.
      if (form.dispatchEvent(new win.Event("reset", { bubbles: true, cancelable: true }))) {
        input.value = input.defaultValue;
        if (native) native.value = "Initial";
      }
    },
    start() {
      input.dispatchEvent(new win.CompositionEvent("compositionstart", { bubbles: true }));
    },
    preedit(value: string) {
      type(value, "insertCompositionText", true);
    },
    end(value: string) {
      input.value = value;
      input.dispatchEvent(
        new win.CompositionEvent("compositionend", { bubbles: true, data: value }),
      );
    },
    finalInput(value: string) {
      type(value, "insertFromComposition");
    },
    type(value: string) {
      type(value, "insertText");
    },
  };
}

const settleReset = () => new Promise((resolve) => setTimeout(resolve, 0));
const finish = (view: ReturnType<typeof mountSuggestion>, value: string) => {
  view.end(value);
  view.finalInput(value);
};

for (const name of ["Autocomplete", "Combobox"] as const) {
  test(`${name} discards a pre-reset composition and its late commit events`, async () => {
    const view = mountSuggestion(name);
    try {
      await Promise.resolve();
      view.start();
      view.preedit("Old preedit");
      view.reset();
      await settleReset();
      expect(view.input.value).toBe("Initial");

      finish(view, "Old commit");
      expect(view.changes).toEqual([]);
      expect(view.input.value).toBe("Initial");
      expect(view.selection()).toBe("Initial");

      view.type("Fresh edit");
      expect(view.changes).toEqual(["Fresh edit"]);
    } finally {
      view.unmount();
    }
  });

  test(`${name} retains composition input received after reset capture`, async () => {
    const view = mountSuggestion(name);
    try {
      await Promise.resolve();
      view.start();
      view.preedit("Old preedit");
      view.form.addEventListener("reset", () => view.preedit("New preedit"), { once: true });
      view.reset();
      await settleReset();
      expect(view.input.value).toBe("New preedit");
      expect(view.changes).toEqual([]);
      if (view.native) {
        expect(view.native.selectedIndex).toBe(0);
        expect(view.native.required).toBe(true);
      }

      finish(view, "New commit");
      expect(view.changes).toEqual(["New commit"]);
      expect(view.input.value).toBe("New commit");
    } finally {
      view.unmount();
    }
  });

  test(`${name} leaves the active composition alone when reset is canceled`, async () => {
    const view = mountSuggestion(name);
    try {
      await Promise.resolve();
      view.start();
      view.preedit("Preedit");
      view.form.addEventListener("reset", (event) => event.preventDefault(), { once: true });
      view.reset();
      await settleReset();
      expect(view.input.value).toBe("Preedit");
      finish(view, "Commit");
      expect(view.changes).toEqual(["Commit"]);
    } finally {
      view.unmount();
    }
  });

  test(`${name} restores the committed default while preserving the newer uncommitted draft`, async () => {
    const view = mountSuggestion(name);
    try {
      await Promise.resolve();
      expect(view.controller.setValue("Previous choice")).toBe(true);
      view.start();
      view.preedit("Old preedit");
      view.form.addEventListener("reset", () => view.preedit("Previous choice"), { once: true });
      view.reset();
      await settleReset();
      expect(view.controller.getValue()).toBe("Initial");
      expect(view.input.value).toBe("Previous choice");
      if (view.native) {
        expect(view.native.selectedIndex).toBe(0);
        expect(view.native.required).toBe(true);
      }
    } finally {
      view.unmount();
    }
  });

  for (const canceled of [false, true]) {
    test(`${name} settles a composition ending in a ${canceled ? "canceled" : "completed"} reset event`, async () => {
      const view = mountSuggestion(name);
      try {
        await Promise.resolve();
        view.start();
        view.preedit("Preedit");
        view.form.addEventListener("reset", () => finish(view, "Commit"), { once: true });
        if (canceled)
          view.form.addEventListener("reset", (event) => event.preventDefault(), { once: true });
        view.reset();
        await settleReset();
        expect(view.changes).toEqual(canceled ? ["Commit"] : []);
        expect(view.input.value).toBe(canceled ? "Commit" : "Initial");
      } finally {
        view.unmount();
      }
    });
  }

  test(`${name} ignores the final input of a composition committed just before reset`, async () => {
    const view = mountSuggestion(name);
    try {
      await Promise.resolve();
      view.start();
      view.preedit("Preedit");
      view.end("Commit");
      view.reset();
      await settleReset();
      view.finalInput("Commit");
      expect(view.changes).toEqual(["Commit"]);
      expect(view.input.value).toBe("Initial");
      view.type("Commit");
      expect(view.changes).toEqual(["Commit", "Commit"]);
    } finally {
      view.unmount();
    }
  });

  test(`${name} keeps a draft after an accepted reset followed by a canceled reset`, async () => {
    const view = mountSuggestion(name);
    try {
      await Promise.resolve();
      view.start();
      view.preedit("Old preedit");
      view.reset();
      view.preedit("New preedit");
      view.form.addEventListener("reset", () => finish(view, "New commit"), { once: true });
      view.form.addEventListener("reset", (event) => event.preventDefault(), { once: true });
      view.reset();
      await settleReset();
      expect(view.changes).toEqual(["New commit"]);
      expect(view.input.value).toBe("New commit");
    } finally {
      view.unmount();
    }
  });
}
