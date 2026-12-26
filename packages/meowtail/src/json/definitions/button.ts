import { defineJsonComponent, jsonSchema as s } from "meowjsx/json";
import { Button, type ButtonProps } from "../../components/button";
import { action, binding, changeSource, value } from "./shared";

/** JSON admission metadata for the existing Button component. */
export const buttonJsonDefinition = /* @__PURE__ */ defineJsonComponent<ButtonProps>(Button, {
  variant: value(s.enum("solid", "soft", "outline", "quiet")),
  tone: value(s.enum("neutral", "accent", "danger")),
  size: value(s.enum("small", "default", "large")),
  className: value(s.string()),
  disabled: binding(s.boolean()),
  onAction: {
    ...action(
      s.object({
        value: s.enum(null),
        reason: s.enum("action-press", "imperative"),
        source: changeSource,
      }),
    ),
    mapArgs: ({ reason, source }) => [{ value: null, reason, source }],
  },
});
