import type { ComponentToolMeta, ComponentMeta } from "meowjsx";

const captureMeta = {
  name: "capture-metadata",
  parts: ["root"],
  capture: { transparent: true },
} as const satisfies ComponentMeta;
const invalidMeta: ComponentMeta = {
  name: "capture-metadata",
  parts: [],
  // @ts-expect-error Capture transparency requires a boolean.
  capture: { transparent: "false" },
};
function Plain() {
  return null;
}
Plain.meta = { capture: { transparent: true } } satisfies ComponentToolMeta;
// @ts-expect-error Capture rejects misspelled fields.
const invalidToolMeta = { capture: { transparant: true } } satisfies ComponentToolMeta;
void [captureMeta, invalidMeta, invalidToolMeta];
