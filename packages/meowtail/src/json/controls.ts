import type { JsonComponentDefinition } from "meowjsx/json";
import { buttonJsonDefinition } from "./definitions/button";
import { inputJsonDefinition } from "./definitions/input";
import { stackJsonDefinition } from "./definitions/stack";

/**
 * A finite catalog of form controls only: Button, Input, and Stack. AssistantView, chat
 * components, Table, Chart and any other name are rejected during JSON admission. This entry
 * does not import the Assistant, chat styles or components, Markdown, or syntax highlighting, so
 * catalogs that only render controls can tree-shake those modules out.
 */
export function createMeowtailControlsCatalog(): ReadonlyMap<string, JsonComponentDefinition> {
  return new Map<string, JsonComponentDefinition>([
    ["Button", buttonJsonDefinition],
    ["Input", inputJsonDefinition],
    ["Stack", stackJsonDefinition],
  ]);
}
