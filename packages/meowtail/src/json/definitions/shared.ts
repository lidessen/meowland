import { jsonSchema as s, type JsonSchema } from "meowjsx/json";

/** Change origins a host may report through a JSON control action. */
export const changeSource = /* @__PURE__ */ s.enum(
  "mouse",
  "touch",
  "pen",
  "keyboard",
  "virtual",
  "programmatic",
  "agent",
);

export const value = <T>(schema: JsonSchema<T>) => ({ kind: "value" as const, schema });
export const binding = <T>(schema: JsonSchema<T>) => ({
  kind: "value" as const,
  schema,
  bindable: true as const,
});
export const action = <const S extends readonly JsonSchema<unknown>[]>(...args: S) => ({
  kind: "action" as const,
  args,
});
