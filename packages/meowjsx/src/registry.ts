import { createPartDescriptor, normalizeRefBinding, isNormalizedRef, partSlot } from "./parts";
import type {
  Child,
  Cleanup,
  Component,
  ComponentMeta,
  ComponentRenderContext,
  CreateContext,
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

export interface HookEntry<Hook> {
  readonly handler: Hook;
  readonly enforce?: RuntimePluginEnforce;
}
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
export function createBaseVNode(context: CreateContext): VNode {
  const props: Props = { ...context.props };
  if (context.children.length > 0)
    props.children = context.children.length === 1 ? context.children[0] : context.children;
  const key = props.key;
  return {
    type: context.type,
    props,
    ...(typeof key === "string" || typeof key === "number" ? { key } : {}),
    ...(context.raw ? { raw: true } : {}),
  };
}
export function runCreateHooks(state: RuntimeState, context: CreateContext): VNode {
  if (context.raw || state.createHooks.length === 0) return createBaseVNode(context);
  const dispatch = (index: number, next: CreateContext): VNode => {
    const entry = state.createHooks[index];
    if (!entry) return createBaseVNode(next);
    return entry.handler(next, (updated) => dispatch(index + 1, updated));
  };
  return dispatch(0, context);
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
export function normalizeHostVNode(vnode: VNode): VNode {
  if (typeof vnode.type !== "string" || !Object.hasOwn(vnode.props, "ref")) return vnode;
  if (isNormalizedRef(vnode.props.ref)) return vnode;
  const normalized = normalizeRefBinding(vnode.props.ref);
  const props = { ...vnode.props };
  if (normalized.ref) (props as Record<string, unknown>).ref = normalized.ref;
  else delete props.ref;
  if (!normalized.part) return { ...vnode, props };
  const current = vnode.componentPart;
  if (
    current &&
    (current.component !== normalized.part.component || current.part !== normalized.part.part)
  )
    throw new Error("meowjsx host refs cannot bind multiple distinct parts");
  (props as Record<string, unknown>)["data-slot"] = partSlot(normalized.part);
  return {
    ...vnode,
    raw: true,
    props,
    componentPart: normalized.part,
    ...(normalized.appearanceParts ? { appearanceParts: normalized.appearanceParts } : {}),
  };
}
export { isNormalizedRef, isPartDescriptor, mountRefBindings } from "./parts";
