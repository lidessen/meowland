import {
  isAsyncIterable,
  isPromiseLike,
  isSignal,
  styleText,
  unwrap,
  type Child,
  type Component,
  type Props,
  type Runtime,
  type VNode,
  type ContextScope,
} from "../src/index";
import { ATTRIBUTE_NAMES, VOID_ELEMENTS, isRecord } from "./html-facts";
import { isKeyedChild, readKeyedEntries } from "../src/keyed";
import { signal } from "../src/reactive";
import { classText } from "../src/style";
import { isLateStaticAttribute } from "./attributes";

type HtmlChunk = string | (() => string);

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}

function renderAttribute(name: string, value: unknown): string {
  const resolved = unwrap(value);
  if (resolved === false || resolved === null || resolved === undefined) return "";
  const attributeName = ATTRIBUTE_NAMES[name] ?? name;
  if (name === "className" || name === "class") {
    const serialized = classText(resolved);
    return serialized ? ` ${attributeName}="${escapeHtml(serialized)}"` : "";
  }
  if (name === "style") {
    const serialized = styleText(resolved);
    return serialized ? ` ${attributeName}="${escapeHtml(serialized)}"` : "";
  }
  if (resolved === true) return ` ${attributeName}`;
  if (typeof resolved === "object") return "";
  return ` ${attributeName}="${escapeHtml(String(resolved))}"`;
}

function renderHostHtml(
  output: HtmlChunk[],
  node: VNode,
  runtime: Runtime,
  contextScope?: ContextScope,
): void {
  const rendered = runtime.targetHooks.transformVNode(node);
  if (typeof rendered.type === "function") {
    renderChild(output, rendered, runtime, contextScope);
    return;
  }

  output.push(`<${rendered.type}`);
  for (const [name, value] of Object.entries(rendered.props)) {
    if (
      name === "children" ||
      name === "key" ||
      name === "ref" ||
      name === "dangerouslySetInnerHTML" ||
      name.startsWith("on")
    )
      continue;
    output.push(
      isLateStaticAttribute(value)
        ? () => renderAttribute(name, value)
        : renderAttribute(name, value),
    );
  }
  output.push(">");
  if (VOID_ELEMENTS.has(rendered.type)) return;
  const innerHtml = unwrap(rendered.props.dangerouslySetInnerHTML);
  if (isRecord(innerHtml) && typeof innerHtml.__html === "string") output.push(innerHtml.__html);
  else renderChild(output, rendered.props.children, runtime, contextScope);
  output.push(`</${rendered.type}>`);
}

function renderComponentHtml(
  output: HtmlChunk[],
  component: Component<any, any>,
  props: Props,
  runtime: Runtime,
  contextScope?: ContextScope,
): void {
  const invocation = runtime.targetHooks.invokeComponent(component, props, contextScope);
  try {
    renderChild(output, invocation.child, runtime, invocation.contextScope ?? contextScope);
  } finally {
    invocation.dispose();
  }
}

function renderChild(
  output: HtmlChunk[],
  node: Child,
  runtime: Runtime,
  contextScope?: ContextScope,
): void {
  if (node === null || node === undefined || typeof node === "boolean") return;

  if (isPromiseLike(node) || isAsyncIterable(node)) {
    throw new Error("meowjsx renderToHtml() cannot render async content");
  }

  if (isSignal(node)) return renderChild(output, unwrap(node) as Child, runtime, contextScope);
  if (isKeyedChild(node)) {
    for (const { value } of readKeyedEntries(node))
      renderChild(output, node.render(signal(value)), runtime, contextScope);
    return;
  }
  if (Array.isArray(node)) {
    for (const child of node) renderChild(output, child, runtime, contextScope);
    return;
  }
  if (typeof node === "string" || typeof node === "number") {
    output.push(escapeHtml(String(node)));
    return;
  }

  if (typeof node.type === "function")
    return renderComponentHtml(output, node.type, node.props, runtime, contextScope);

  const replacement = runtime.targetHooks.replacementFor(node);
  if (replacement)
    return renderComponentHtml(output, replacement, node.props, runtime, contextScope);
  renderHostHtml(output, node, runtime, contextScope);
}

/**
 * Static HTML output for content and site rendering. It reuses the runtime's
 * component, hook, and override semantics through `RuntimeTargetHooks` and adds
 * only the HTML facts. It never mounts into a document or invokes element refs.
 */
export function renderToHtmlWithRuntime(runtime: Runtime, node: Child): string {
  const output: HtmlChunk[] = [];
  renderChild(output, node, runtime);
  return output.map((chunk) => (typeof chunk === "string" ? chunk : chunk())).join("");
}
