import type { Component, Props } from "./types";

/** Shared with keyed children so the dev guard can recognize them without importing keyed. */
export const keyedBrand = Symbol("meowjsx.keyed");

export function isSignalLike(value: unknown): boolean {
  return (
    value !== null &&
    (typeof value === "object" || typeof value === "function") &&
    "value" in value &&
    "subscribe" in value &&
    typeof (value as { subscribe?: unknown }).subscribe === "function"
  );
}

export function isVNodeLike(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as { type?: unknown; props?: unknown };
  return (
    "type" in candidate &&
    "props" in candidate &&
    (typeof candidate.type === "string" || typeof candidate.type === "function") &&
    typeof candidate.props === "object" &&
    candidate.props !== null
  );
}

export function isKeyedLike(value: unknown): boolean {
  return typeof value === "object" && value !== null && keyedBrand in value;
}

export function isRawLike(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  return (
    Object.hasOwn(value, "raw") &&
    (value as { raw?: unknown }).raw === true &&
    ("type" in value || "props" in value)
  );
}

/** DOM nodes are detected structurally so core stays free of DOM type declarations. */
export function isDomNodeLike(value: unknown): boolean {
  if (typeof value !== "object" || value === null) return false;
  const candidate = value as { nodeType?: unknown; nodeName?: unknown; cloneNode?: unknown };
  return (
    typeof candidate.nodeType === "number" &&
    typeof candidate.nodeName === "string" &&
    typeof candidate.cloneNode === "function"
  );
}

function isPlainObject(value: object): boolean {
  const prototype: unknown = Object.getPrototypeOf(value);
  if (prototype === null || prototype === Object.prototype) return true;
  // Plain objects from another realm (for example an iframe or vm context) have a foreign prototype.
  return (
    Object.getPrototypeOf(prototype) === null &&
    (prototype as { constructor?: { name?: string } }).constructor?.name === "Object"
  );
}

/**
 * True only for a plain props object. Signals, VNodes (including raw VNodes),
 * keyed children, arrays, DOM nodes, functions and primitives are children, not props.
 */
export function isPropsObject(value: unknown): value is Props {
  if (typeof value !== "object" || value === null) return false;
  if (Array.isArray(value)) return false;
  if (isVNodeLike(value) || isRawLike(value)) return false;
  if (isKeyedLike(value) || isSignalLike(value) || isDomNodeLike(value)) return false;
  return isPlainObject(value);
}

/** Read NODE_ENV on demand so runtime toggles and bundler replacements both work. */
export function isDevelopment(): boolean {
  return (
    (globalThis as { process?: { env?: { NODE_ENV?: string } } }).process?.env?.NODE_ENV !==
    "production"
  );
}

function describeType(type: string | Component<any, any>): string {
  if (typeof type === "string") return JSON.stringify(type);
  return type.name ? `component ${type.name}` : "an anonymous component";
}

function describeInvalidProps(props: unknown): string {
  if (Array.isArray(props)) return "an array";
  if (isVNodeLike(props) || isRawLike(props)) return "a VNode";
  if (isKeyedLike(props)) return "a keyed child";
  if (isSignalLike(props)) return "a Signal";
  if (isDomNodeLike(props)) return "a DOM node";
  if (typeof props === "function") return "a function";
  if (typeof props === "object" && props !== null) {
    const prototype = Object.getPrototypeOf(props) as { constructor?: { name?: string } } | null;
    const name = prototype?.constructor?.name;
    return name && name !== "Object" ? `an instance of ${name}` : "a non-plain object";
  }
  return `a ${typeof props}`;
}

/**
 * Development-only validation for `h`. Production bundles pay one NODE_ENV read
 * and skip every shape check; automatic JSX calls create VNodes directly.
 */
export function assertHProps(type: string | Component<any, any>, props: unknown): void {
  if (!isDevelopment()) return;
  if (props === null || props === undefined) return;
  if (isPropsObject(props)) return;
  const label = typeof type === "string" ? JSON.stringify(type) : "Component";
  throw new TypeError(
    `meowjsx h(${describeType(type)}) received ${describeInvalidProps(props)} as props. ` +
      `Props must be a plain object, null, or undefined. ` +
      `Pass content as children instead, for example h(${label}, null, value).`,
  );
}
