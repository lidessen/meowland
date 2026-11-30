import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime } from "meowjsx";
import { createAnnouncements } from "../../../src/internal/announcer";
import { registerShortcut } from "../../../src/internal/shortcuts";

test("shortcuts route to the active layer and release the shared listener", () => {
  const win = new Window();
  const document = win.document as unknown as Document;
  let adds = 0;
  let removes = 0;
  const add = document.addEventListener.bind(document);
  const remove = document.removeEventListener.bind(document);
  document.addEventListener = (...args: Parameters<typeof add>) => {
    adds += 1;
    add(...args);
  };
  document.removeEventListener = (...args: Parameters<typeof remove>) => {
    removes += 1;
    remove(...args);
  };
  const keys: string[] = [];
  let layer = -1;
  const releaseGlobal = registerShortcut(document, (event) => {
    keys.push(`global:${event.key}`);
    return true;
  });
  const releaseLayer = registerShortcut(
    document,
    (event) => {
      keys.push(`layer:${event.key}`);
      return true;
    },
    { priority: () => layer },
  );
  const press = () =>
    win.document.dispatchEvent(new win.KeyboardEvent("keydown", { key: "Escape" }));
  press();
  layer = 1;
  press();
  releaseLayer();
  press();
  releaseGlobal();
  releaseGlobal();
  press();
  expect(keys).toEqual(["global:Escape", "layer:Escape", "global:Escape"]);
  expect(adds).toBe(1);
  expect(removes).toBe(1);
});

test("announcements share one live region per runtime and actual root", async () => {
  const win = new Window();
  const document = win.document as unknown as Document;
  const container = document.createElement("div");
  document.body.append(container);
  const shadow = container.attachShadow({ mode: "open" });
  const inside = document.createElement("span");
  shadow.append(inside);
  const runtime = createRuntime();
  const first = createAnnouncements(runtime);
  const sameRoot = createAnnouncements(runtime);
  const otherRoot = createAnnouncements(runtime);
  const releaseFirst = first.attach(container);
  const releaseSame = sameRoot.attach(container);
  const releaseOther = otherRoot.attach(inside);
  first.announce("Copied");
  sameRoot.announce("Finished");
  otherRoot.announce("Error", "assertive");
  await Promise.resolve();
  await Promise.resolve();
  expect(document.querySelectorAll("[data-meowtail-announcer]")).toHaveLength(1);
  expect(document.querySelector('[role="status"]')?.textContent).toBe("Copied Finished");
  expect(shadow.querySelector('[role="alert"]')?.textContent).toBe("Error");
  releaseFirst();
  expect(document.querySelector("[data-meowtail-announcer]")).not.toBeNull();
  releaseSame();
  releaseOther();
  expect(document.querySelector("[data-meowtail-announcer]")).toBeNull();
  expect(shadow.querySelector("[data-meowtail-announcer]")).toBeNull();
});
