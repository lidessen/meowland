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
import { AsyncBoundary, type AsyncBoundaryProps, type LazyComponent } from "../src/async";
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

export interface HtmlStreamOptions {
  readonly mode?: "out-of-order" | "in-order";
  readonly nonce?: string;
}

export async function* renderToHtmlStreamWithRuntime(
  runtime: Runtime,
  node: Child,
  options: HtmlStreamOptions = {},
): AsyncIterable<string> {
  const mode = options.mode ?? "out-of-order";
  type Result = { id: number; html: string; reveal: () => void };
  const pending = new Set<Promise<Result>>();
  let boundaryId = 0;

  async function collect(
    child: Child,
    scope?: ContextScope,
    visible?: Promise<void>,
  ): Promise<string> {
    const chunks: string[] = [];
    for await (const chunk of streamChild(child, scope, visible)) chunks.push(chunk);
    return chunks.join("");
  }

  async function boundaryContent(
    props: AsyncBoundaryProps,
    scope?: ContextScope,
    visible?: Promise<void>,
  ): Promise<string> {
    try {
      return await collect(props.children, scope, visible);
    } catch (error) {
      const fallback =
        typeof props.error === "function" ? props.error(error, () => {}) : (props.error ?? null);
      return collect(fallback, scope, visible);
    }
  }

  async function* streamComponent(
    component: Component<any, any>,
    props: Props,
    scope?: ContextScope,
    visible?: Promise<void>,
  ): AsyncIterable<string> {
    if (component === AsyncBoundary) {
      const boundary = props as AsyncBoundaryProps;
      if (mode === "in-order") {
        yield await boundaryContent(boundary, scope, visible);
        return;
      }
      const id = ++boundaryId;
      let reveal!: () => void;
      const childVisible = new Promise<void>((resolve) => {
        reveal = resolve;
      });
      const task = (async (): Promise<Result> => {
        const html = await boundaryContent(boundary, scope, childVisible);
        await visible;
        return { id, html, reveal };
      })();
      // Observe rejection even if the shell is still streaming.
      void task.catch(() => {});
      pending.add(task);
      yield `<!--meow-b-start:${id}-->`;
      yield* streamChild(boundary.fallback ?? null, scope, visible);
      yield `<!--meow-b-end:${id}-->`;
      return;
    }
    if (
      "preload" in component &&
      typeof component.preload === "function" &&
      "peek" in component &&
      typeof component.peek === "function"
    ) {
      const lazyComponent = component as LazyComponent<any>;
      component = lazyComponent.peek() ?? (await lazyComponent.preload());
    }
    const invocation = runtime.targetHooks.invokeComponent(component, props, scope);
    try {
      yield* streamChild(invocation.child, invocation.contextScope ?? scope, visible);
    } finally {
      invocation.dispose();
    }
  }

  async function* streamChild(
    child: Child,
    scope?: ContextScope,
    visible?: Promise<void>,
  ): AsyncIterable<string> {
    if (child === null || child === undefined || typeof child === "boolean") return;
    if (isPromiseLike(child)) {
      yield* streamChild(
        (await Promise.resolve(child as PromiseLike<unknown>)) as Child,
        scope,
        visible,
      );
      return;
    }
    if (isAsyncIterable(child)) {
      let latest: Child;
      let hasValue = false;
      for await (const value of child) {
        latest = value as Child;
        hasValue = true;
      }
      if (hasValue) yield* streamChild(latest!, scope, visible);
      return;
    }
    if (isSignal(child)) {
      yield* streamChild(unwrap(child) as Child, scope, visible);
      return;
    }
    if (isKeyedChild(child)) {
      for (const { value } of readKeyedEntries(child))
        yield* streamChild(child.render(signal(value)), scope, visible);
      return;
    }
    if (Array.isArray(child)) {
      for (const item of child) yield* streamChild(item, scope, visible);
      return;
    }
    if (typeof child === "string" || typeof child === "number") {
      yield escapeHtml(String(child));
      return;
    }
    if (typeof child.type === "function") {
      yield* streamComponent(child.type, child.props, scope, visible);
      return;
    }
    const replacement = runtime.targetHooks.replacementFor(child);
    if (replacement) {
      yield* streamComponent(replacement, child.props, scope, visible);
      return;
    }
    const rendered = runtime.targetHooks.transformVNode(child);
    if (typeof rendered.type === "function") {
      yield* streamChild(rendered, scope, visible);
      return;
    }
    const attributes: HtmlChunk[] = [];
    let deferred = false;
    for (const [name, value] of Object.entries(rendered.props)) {
      if (
        name === "children" ||
        name === "key" ||
        name === "ref" ||
        name === "dangerouslySetInnerHTML" ||
        name.startsWith("on")
      )
        continue;
      if (isLateStaticAttribute(value)) {
        deferred = true;
        attributes.push(() => renderAttribute(name, value));
      } else attributes.push(renderAttribute(name, value));
    }
    const tag = rendered.type;
    const innerHtml = unwrap(rendered.props.dangerouslySetInnerHTML);
    const inner = async function* (): AsyncIterable<string> {
      if (VOID_ELEMENTS.has(tag)) return;
      if (isRecord(innerHtml) && typeof innerHtml.__html === "string") yield innerHtml.__html;
      else yield* streamChild(rendered.props.children, scope, visible);
      yield `</${tag}>`;
    };
    if (deferred) {
      const chunks: HtmlChunk[] = [`<${tag}`, ...attributes, ">"];
      for await (const chunk of inner()) chunks.push(chunk);
      yield chunks.map((chunk) => (typeof chunk === "string" ? chunk : chunk())).join("");
    } else {
      yield `<${tag}${attributes.join("")}>`;
      yield* inner();
    }
  }

  yield* streamChild(node);
  const nonce = options.nonce === undefined ? "" : ` nonce="${escapeHtml(options.nonce)}"`;
  while (pending.size) {
    const { task, result } = await Promise.race(
      [...pending].map((task) => task.then((result) => ({ task, result }))),
    );
    pending.delete(task);
    const { id, html, reveal } = result;
    reveal();
    yield `<template id="meow-t-${id}">${html}</template><script${nonce}>(()=>{const t=document.getElementById("meow-t-${id}"),w=document.createTreeWalker(document,NodeFilter.SHOW_COMMENT);let s,e,n;while(n=w.nextNode()){if(n.data==="meow-b-start:${id}")s=n;else if(n.data==="meow-b-end:${id}"){e=n;break}}if(t&&s&&e){const r=document.createRange();r.setStartAfter(s);r.setEndBefore(e);r.deleteContents();e.parentNode.insertBefore(t.content.cloneNode(true),e)}t?.remove();document.currentScript?.remove()})()</script>`;
  }
}

export async function renderToHtmlAsyncWithRuntime(runtime: Runtime, node: Child): Promise<string> {
  const chunks: string[] = [];
  for await (const chunk of renderToHtmlStreamWithRuntime(runtime, node, { mode: "in-order" }))
    chunks.push(chunk);
  return chunks.join("");
}
