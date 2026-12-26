import { defineJsonComponent, jsonSchema as s } from "meowjsx/json";
import { Input, inputTypes, type InputProps } from "../../components/input";
import { action, binding, changeSource, value } from "./shared";

/** JSON admission metadata for the existing Input component. */
export const inputJsonDefinition = /* @__PURE__ */ defineJsonComponent<InputProps>(Input, {
  type: value(s.enum(...inputTypes)),
  className: value(s.string()),
  value: binding(s.string()),
  defaultValue: value(s.string()),
  placeholder: value(s.string()),
  disabled: binding(s.boolean()),
  readOnly: binding(s.boolean()),
  onValueChange: {
    ...action(
      s.object({
        value: s.string(),
        reason: s.enum("input-edit", "imperative"),
        source: changeSource,
      }),
    ),
    mapArgs: (next, { reason, source }) => [{ value: next, reason, source }],
  },
});
