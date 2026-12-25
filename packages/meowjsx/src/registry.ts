import { createPartDescriptor, partSlot } from "./parts";
import type {
  Child,
  Cleanup,
  Component,
  ComponentMeta,
  ComponentRenderContext,
  CreateHook,
  LifecycleScope,
  Props,
  RenderHook,
  ResolveComponentHook,
  PrepareContainerHook,
  Runtime,
  RuntimePluginEnforce,
  VNode,
} from "./types";
import { contextScopeForProvider, runComponentBody, type ContextScope } from "./context";
import { createLifecycleScope } from "./lifecycle";
import { normalizeHostVNode, type HookEntry } from "./vnode";

export type { HookEntry };
export interface RuntimeState {
  createHooks: HookEntry<CreateHook>[];
  renderHooks: HookEntry<RenderHook>[];
  resolveComponentHooks: HookEntry<ResolveComponentHook>[];
  containerHooks: HookEntry<PrepareContainerHook>[];
  overrides: Map<string, Component<any>>;
}
export function addHook<Hook>(
  hooks: HookEntry<Hook>[],
  handler: Hook,
  enforce: RuntimePluginEnforce | undefined,
): HookEntry<Hook> {
  const entry: HookEntry<Hook> = { handler, enforce };
  if (enforce === "pre") {
    const index = hooks.findIndex((hook) => hook.enforce !== "pre");
    if (index >= 0) hooks.splice(index, 0, entry);
    else hooks.push(entry);
    return entry;
  }
  if (enforce === "post") hooks.push(entry);
  else {
    const index = hooks.findIndex((hook) => hook.enforce === "post");
    if (index >= 0) hooks.splice(index, 0, entry);
    else hooks.push(entry);
  }
  return entry;
}
export function removeHook<Hook>(hooks: HookEntry<Hook>[], entry: HookEntry<Hook>): void {
  const index = hooks.indexOf(entry);
  if (index >= 0) hooks.splice(index, 1);
}

export function createComponentNames() {
  const names = new Map<string, Component<any, any>>();
  const slots = new Map<string, string>();
  const checked = new WeakSet<Component<any, any>>();
  return (component: Component<any, any>, original = component) => {
    const meta = component.meta;
    if (!meta?.name && !meta?.parts) return;
    if (!meta.name?.trim())
      throw new Error("meowjsx components with parts need a nonempty meta.name");
    const owner = original.meta?.name === meta.name ? original : component;
    const existing = names.get(meta.name);
    if (existing && existing !== owner)
      throw new Error(`meowjsx component name ${meta.name} is already in use`);
    if (checked.has(component)) return;
    const declared = new Map<string, string>();
    for (const part of meta.parts ?? []) {
      if (typeof part !== "string" || !part.trim())
        throw new Error(`meowjsx component ${meta.name} has an invalid meta.parts entry`);
      const slot = partSlot({ component: meta.name, part });
      const identity = `${meta.name}/${part}`;
      if (declared.has(slot) || (slots.has(slot) && slots.get(slot) !== identity))
        throw new Error(`meowjsx components share data-slot ${slot}`);
      declared.set(slot, identity);
    }
    for (const [slot, identity] of declared) slots.set(slot, identity);
    names.set(meta.name, owner);
    checked.add(component);
  };
}

export function createComponentContext<Meta extends ComponentMeta, PropsType extends object>(
  runtime: Runtime,
  component: Component<PropsType, Meta>,
  props: PropsType,
  scope: LifecycleScope,
): ComponentRenderContext<Meta, PropsType> {
  const annotation = component.meta;
  const meta = (
    annotation?.parts
      ? annotation
      : { ...annotation, name: annotation?.name ?? "anonymous", parts: [] }
  ) as Meta;
  const bindings = Object.create(null) as Record<string, ReturnType<typeof createPartDescriptor>>;
  for (const part of meta.parts)
    bindings[part] = createPartDescriptor(
      meta.name,
      part,
      props as unknown as Readonly<Record<string, unknown>>,
      meta,
    );
  return {
    runtime: scope.runtime,
    effect: scope.effect,
    onCleanup: scope.onCleanup,
    get abortSignal() {
      return scope.abortSignal;
    },
    component: meta,
    props,
    parts: Object.freeze(bindings) as ComponentRenderContext<Meta, PropsType>["parts"],
  };
}
interface ComponentInvocation {
  child: Child;
  dispose: Cleanup;
  contextScope?: ContextScope;
}
export function invokeComponent(
  component: Component<any, any>,
  props: Props,
  runtime: Runtime,
  contextScope?: ContextScope,
): ComponentInvocation {
  const scope = createLifecycleScope(runtime);
  const componentContext = createComponentContext(runtime, component, props, scope);
  try {
    return {
      child: runComponentBody(contextScope, () => component(props, componentContext)),
      contextScope: contextScopeForProvider(component, props.value, contextScope),
      dispose: scope.dispose,
    };
  } catch (error) {
    scope.dispose();
    throw error;
  }
}
export function runRenderHooks(state: RuntimeState, runtime: Runtime, vnode: VNode): VNode {
  if (state.renderHooks.length === 0) return vnode;
  const dispatch = (index: number, node: VNode): VNode => {
    const entry = state.renderHooks[index];
    if (!entry) return node;
    return entry.handler({ vnode: node, runtime }, (updated) => dispatch(index + 1, updated));
  };
  return normalizeHostVNode(dispatch(0, vnode));
}
export { isNormalizedRef, isPartDescriptor, mountRefBindings } from "./parts";
