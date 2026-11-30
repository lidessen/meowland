import { partSlot } from "meowjsx";
import { cloneJsonValue, type JsonValue } from "meowjsx/json";
import { getElementPart } from "meowjsx/web";
import { getAgentActions } from "../internal/agent-actions";
import { activeElementInRoot, elementByIdInRoot } from "../shared/dom-root";

export interface AgentNode {
  ref: string;
  part: string | null;
  role: string | null;
  label: string;
  value: string | null;
  state: Record<string, string>;
  actions: readonly string[];
  disabled: boolean;
  confirm: boolean;
}

export interface AgentAction {
  targetRef: string;
  type: string;
  value?: JsonValue;
}

export interface AgentActionReceipt {
  source: "agent";
  type: AgentAction["type"];
  targetRef: string;
  part: string | null;
}

export interface AgentAuthorization {
  readonly action: Readonly<AgentAction>;
  readonly target: AgentNode;
}

export interface AgentBridgeOptions {
  root: Element;
  authorize?: (request: AgentAuthorization) => boolean | Promise<boolean>;
  onAction?: (receipt: AgentActionReceipt) => void;
}

export interface AgentQuery {
  part?: string;
  role?: string;
  label?: string;
}

const actionable =
  "button, input, select, textarea, a[href], [role], [contenteditable], [tabindex]";
const candidates = `[data-slot], ${actionable}`;
const visibleState = new Set([
  "data-active",
  "data-open",
  "data-closed",
  "data-checked",
  "data-unchecked",
  "data-indeterminate",
  "data-pressed",
  "data-selected",
  "data-current",
  "data-highlighted",
  "data-disabled",
  "data-readonly",
  "data-required",
  "data-invalid",
  "data-pending",
  "data-ready",
  "data-streaming",
  "data-error",
  "data-status",
  "data-presence",
  "data-orientation",
  "data-side",
  "data-align",
  "data-modality",
  "aria-checked",
  "aria-selected",
  "aria-expanded",
  "aria-pressed",
  "aria-invalid",
  "aria-busy",
]);

function parent(element: Element): Element | null {
  if (element.parentElement) return element.parentElement;
  const root = element.getRootNode();
  return "host" in root ? (root as ShadowRoot).host : null;
}

function blocked(element: Element): boolean {
  for (let current: Element | null = element; current; current = parent(current)) {
    if (current.matches('[data-agent-hidden], [hidden], [inert], [aria-hidden="true"]'))
      return true;
    const style = current.ownerDocument.defaultView?.getComputedStyle(current);
    if (
      style?.display === "none" ||
      style?.visibility === "hidden" ||
      style?.visibility === "collapse"
    )
      return true;
  }
  return false;
}

function disabled(element: Element): boolean {
  for (let current: Element | null = element; current; current = parent(current)) {
    if (current.matches(':disabled, [aria-disabled="true"], [data-disabled]')) return true;
  }
  return false;
}

function hasAncestor(element: Element, selector: string): boolean {
  for (let current: Element | null = element; current; current = parent(current)) {
    if (current.matches(selector)) return true;
  }
  return false;
}

function visibleText(element: Element): string {
  if (blocked(element)) return "";
  if (hasAncestor(element, "[data-agent-secret]")) return "[REDACTED]";
  return Array.from(element.childNodes, (child) =>
    child.nodeType === 3
      ? (child.textContent ?? "")
      : child.nodeType === 1
        ? visibleText(child as Element)
        : "",
  )
    .join(" ")
    .replace(/\s+/g, " ")
    .trim();
}

function label(element: Element): string {
  if (hasAncestor(element, "[data-agent-secret]")) return "[REDACTED]";
  const explicit = element.getAttribute("aria-label");
  if (explicit) return explicit;
  const labelledBy = element.getAttribute("aria-labelledby");
  if (labelledBy) {
    const text = labelledBy
      .split(/\s+/)
      .map((id) => elementByIdInRoot(element, id))
      .filter((item): item is HTMLElement => item !== null)
      .map(visibleText)
      .join(" ")
      .trim();
    if (text) return text;
  }
  if ("labels" in element) {
    const labels = (element as HTMLInputElement).labels;
    if (labels?.length) return Array.from(labels, visibleText).join(" ").trim();
  }
  return element.getAttribute("placeholder") || visibleText(element);
}

function role(element: Element): string | null {
  const explicit = element.getAttribute("role");
  if (explicit) return explicit;
  switch (element.localName) {
    case "button":
      return "button";
    case "a":
      return element.hasAttribute("href") ? "link" : null;
    case "select":
      return element.hasAttribute("multiple") ? "listbox" : "combobox";
    case "textarea":
      return "textbox";
    case "input": {
      const type = (element as HTMLInputElement).type;
      if (type === "hidden") return null;
      if (type === "checkbox" || type === "radio") return type;
      if (["button", "submit", "reset"].includes(type)) return "button";
      if (type === "range") return "slider";
      if (type === "number") return "spinbutton";
      if (type === "search") return "searchbox";
      return "textbox";
    }
    default:
      return null;
  }
}

function hostActions(element: Element): string[] {
  const capabilities: string[] = [];
  if (
    typeof (element as HTMLElement).click === "function" &&
    element.matches(
      "button, a[href], input, [role=button], [role=link], [role=menuitem], [role=tab]",
    )
  )
    capabilities.push("click");
  if (
    element.matches(
      "input:not([type]), input:not([type=checkbox], [type=radio], [type=button], [type=submit], [type=reset], [type=file]), textarea, [contenteditable]",
    )
  )
    capabilities.push("input");
  if (element.localName === "select") capabilities.push("select");
  if (
    typeof (element as HTMLElement).focus === "function" &&
    element.matches("button, a[href], input, select, textarea, [tabindex], [contenteditable]")
  )
    capabilities.push("focus");
  return capabilities;
}

function actOnHost(element: HTMLElement, action: Readonly<AgentAction>): boolean {
  if (action.type === "click") {
    element.click();
    return true;
  }
  if (action.type === "focus") {
    if (activeElementInRoot(element) === element) return false;
    element.focus();
    return activeElementInRoot(element) === element;
  }
  if (typeof action.value !== "string") throw new Error("Agent host input requires a string");
  if (element.matches("[readonly], [aria-readonly=true]")) return false;
  if (action.type === "select") {
    const select = element as HTMLSelectElement;
    if (
      !Array.from(select.options).some(
        (option) =>
          option.value === action.value &&
          !option.disabled &&
          !option.closest("optgroup[disabled]"),
      )
    )
      return false;
  }
  const field = element as HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement;
  const editable = element.hasAttribute("contenteditable");
  const before = editable ? element.textContent : field.value;
  if (before === action.value) return false;
  const view = element.ownerDocument.defaultView;
  if (!view) throw new Error("Agent target has no DOM window");
  if (editable) element.textContent = action.value;
  else field.value = action.value;
  element.dispatchEvent(new view.Event("input", { bubbles: true, composed: true }));
  element.dispatchEvent(new view.Event("change", { bubbles: true, composed: true }));
  return true;
}

/** Inspect and operate only the mounted subtree provided by the host. */
export function createAgentBridge(options: AgentBridgeOptions) {
  const refs = new WeakMap<Element, string>();
  const elements = new Map<string, Element>();
  let nextRef = 0;

  function describe(element: Element): AgentNode {
    let ref = refs.get(element);
    if (!ref) {
      ref = `agent-${++nextRef}`;
      refs.set(element, ref);
    }
    elements.set(ref, element);
    const state: Record<string, string> = {};
    for (const attribute of element.attributes) {
      if (visibleState.has(attribute.name)) state[attribute.name] = attribute.value;
    }
    if ("checked" in element && typeof (element as HTMLInputElement).checked === "boolean")
      state.checked = String((element as HTMLInputElement).checked);
    const value =
      element.matches("input[type=password]") || hasAncestor(element, "[data-agent-secret]")
        ? "[REDACTED]"
        : "value" in element && typeof (element as HTMLInputElement).value === "string"
          ? (element as HTMLInputElement).value
          : element.hasAttribute("contenteditable")
            ? element.textContent
            : null;
    const part = getElementPart(element);
    return {
      ref,
      part: part ? partSlot(part) : null,
      role: role(element),
      label: label(element),
      value,
      state,
      actions: part ? [...(getAgentActions(element)?.keys() ?? [])] : hostActions(element),
      disabled: disabled(element),
      confirm: hasAncestor(element, "[data-agent-confirm]"),
    };
  }

  function snapshot(): AgentNode[] {
    elements.clear();
    const found = [...options.root.querySelectorAll(candidates)];
    if (options.root.matches(candidates)) found.unshift(options.root);
    return found
      .filter(
        (element) =>
          (getElementPart(element) || element.matches(actionable)) &&
          !blocked(element) &&
          !(element.localName === "input" && (element as HTMLInputElement).type === "hidden"),
      )
      .map(describe);
  }

  function query(filter: AgentQuery = {}): AgentNode[] {
    return snapshot().filter(
      (node) =>
        (filter.part === undefined || node.part === filter.part) &&
        (filter.role === undefined || node.role === filter.role) &&
        (filter.label === undefined || node.label === filter.label),
    );
  }

  async function act(action: AgentAction): Promise<AgentActionReceipt> {
    const request: Readonly<AgentAction> = Object.freeze({
      targetRef: action.targetRef,
      type: action.type,
      ...(action.value === undefined ? {} : { value: cloneJsonValue(action.value) }),
    });
    const element = elements.get(request.targetRef) as HTMLElement | undefined;
    const check = () => {
      if (
        !element ||
        !(element === options.root || options.root.contains(element)) ||
        blocked(element) ||
        disabled(element)
      )
        throw new Error("Agent target is unavailable or disabled");
      const target = describe(element);
      if (!target.actions.includes(request.type)) throw new Error("Unsupported agent action");
      return target;
    };
    let target = check();
    const authorizedPart = getElementPart(element!);
    const authorizedAction = getAgentActions(element!)?.get(request.type);
    if (target.confirm || options.authorize) {
      const authorizedTarget = JSON.stringify(target);
      const wasSecret = hasAncestor(element!, "[data-agent-secret]");
      if (!options.authorize || !(await options.authorize({ action: request, target })))
        throw new Error("Agent permission denied");
      target = check();
      if (
        authorizedPart !== getElementPart(element!) ||
        authorizedAction !== getAgentActions(element!)?.get(request.type) ||
        authorizedTarget !== JSON.stringify(target) ||
        wasSecret !== hasAncestor(element!, "[data-agent-secret]")
      )
        throw new Error("Agent target changed during authorization");
    }
    const accepted = authorizedPart
      ? authorizedAction?.(request.value)
      : actOnHost(element!, request);
    if (!accepted) throw new Error("Agent action was refused or made no change");
    const receipt: AgentActionReceipt = {
      source: "agent",
      type: request.type,
      targetRef: request.targetRef,
      part: target.part,
    };
    options.onAction?.(receipt);
    return receipt;
  }
  return { snapshot, query, act };
}
