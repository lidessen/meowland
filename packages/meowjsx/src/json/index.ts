import { claimRealmModule } from "../realm";

claimRealmModule("json", {});

export {
  cloneJsonValue,
  jsonSchema,
  JsonViewError,
  describeJsonSchema,
  validateJsonValue,
} from "./schema";
export type { JsonSchema, JsonValue, JsonPrimitive } from "./schema";
export { defineJsonComponent, parseJsonView, createJsonView, describeJsonCatalog } from "./view";
export type {
  JsonValueProperty,
  JsonActionProperty,
  JsonPropsDefinition,
  JsonComponentDefinition,
  JsonCatalog,
  JsonNode,
  JsonView,
  JsonViewOptions,
} from "./view";
