import { defineJsonComponent, jsonSchema as s } from "meowjsx/json";
import { Stack } from "../../components/stack";
import { value } from "./shared";

/** JSON admission metadata for the existing Stack component. */
export const stackJsonDefinition = /* @__PURE__ */ defineJsonComponent(Stack, {
  gap: value(s.enum("none", "group", "section", "panel")),
  rowGap: value(s.enum("auto", "none", "group", "section", "panel")),
  columnGap: value(s.enum("auto", "none", "group", "section", "panel")),
  align: value(s.enum("start", "center", "end", "stretch", "baseline")),
  justify: value(s.enum("start", "center", "end", "between")),
  className: value(s.string()),
});
