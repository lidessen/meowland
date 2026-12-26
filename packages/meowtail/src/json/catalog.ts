import type { JsonComponentDefinition } from "meowjsx/json";
import { assistantJsonDefinition } from "./definitions/assistant";
import { buttonJsonDefinition } from "./definitions/button";
import { inputJsonDefinition } from "./definitions/input";
import { stackJsonDefinition } from "./definitions/stack";

export { assistantJsonSchemas } from "./schemas";

/** A finite catalog of the original public components, not an alternate UI implementation. */
export function createMeowtailCatalog(): ReadonlyMap<string, JsonComponentDefinition> {
  return new Map<string, JsonComponentDefinition>([
    ["AssistantView", assistantJsonDefinition],
    ["Button", buttonJsonDefinition],
    ["Input", inputJsonDefinition],
    ["Stack", stackJsonDefinition],
  ]);
}
