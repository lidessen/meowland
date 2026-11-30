import type { Component, ComponentToolMeta, Context } from "meowjsx";

declare module "meowjsx" {
  interface ComponentToolMeta {
    inspection?: { transparent: boolean };
  }
}

const Typed: Component<{ label: string }> = Object.assign(({ label }: { label: string }) => label, {
  meta: { inspection: { transparent: true } },
});
void Typed;
// @ts-expect-error Metadata extension values must match their declared types.
const invalidInspection = { inspection: { transparent: "true" } } satisfies ComponentToolMeta;
// @ts-expect-error Misspelled metadata namespaces are rejected.
const invalidNamespace = { inspectoin: { transparent: true } } satisfies ComponentToolMeta;
void [invalidInspection, invalidNamespace];

function Plain() {
  return "plain";
}
Plain.meta = { inspection: { transparent: true } } satisfies ComponentToolMeta;
// @ts-expect-error satisfies checks metadata on untyped ordinary functions.
const Invalid = { inspection: { transparent: "false" } } satisfies ComponentToolMeta;
void Invalid;

function Card(_props: { title: string }, context: Context<typeof Card, { title: string }>): string {
  const root = context.parts.root;
  // @ts-expect-error Component parts are finite.
  const invalid = context.parts.missing;
  return root.component + invalid.part;
}
Card.meta = { name: "metadata-card", parts: ["root"] } as const;
