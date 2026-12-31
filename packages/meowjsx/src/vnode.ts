import { assertHProps } from "./guard";
import { isNormalizedRef, normalizeRefBinding, partSlot } from "./parts";
import { claimRealmModule } from "./realm";
import type {
  Child,
  Component,
  CreateContext,
  CreateHook,
  FragmentComponent,
  HFactory,
  Props,
  Runtime,
  RuntimePluginEnforce,
  VNode,
} from "./types";

claimRealmModule("vnode", {});

export interface HookEntry<Hook> {
  readonly handler: Hook;
  readonly enforce?: RuntimePluginEnforce;
}

export const defaultCreateHooks: HookEntry<CreateHook>[] = [];

export const Fragment: FragmentComponent = (props) => props.children ?? null;

let fragments: WeakSet<Function> | undefined;

export function createFragment(): FragmentComponent {
  const fragment: FragmentComponent = (props) => props.children ?? null;
  (fragments ??= new WeakSet()).add(fragment);
  return fragment;
}

export function isFragment(component: Function): boolean {
  return component === Fragment || fragments?.has(component) === true;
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

export function runCreateHooks(
  createHooks: readonly HookEntry<CreateHook>[],
  context: CreateContext,
): VNode {
  if (context.raw || createHooks.length === 0) return createBaseVNode(context);
  const dispatch = (index: number, next: CreateContext): VNode => {
    const entry = createHooks[index];
    if (!entry) return createBaseVNode(next);
    return entry.handler(next, (updated) => dispatch(index + 1, updated));
  };
  return dispatch(0, context);
}

export function createVNode(
  createHooks: readonly HookEntry<CreateHook>[],
  type: string | Component<any, any>,
  props: object | null,
  children: Child[],
  runtime?: Runtime,
): VNode {
  const context: CreateContext = {
    type,
    props: { ...props },
    children,
    runtime: runtime as Runtime,
  };
  // Only a host ref can carry a part, and a part bypasses create hooks; skip the probe otherwise.
  if (typeof type === "string" && Object.hasOwn(context.props, "ref")) {
    const normalized = normalizeHostVNode(createBaseVNode(context));
    if (normalized.raw) return normalized;
  }
  return normalizeHostVNode(runCreateHooks(createHooks, context));
}

export function createRawVNode(
  type: string,
  props: Props | null,
  children: Child[],
  runtime?: Runtime,
): VNode {
  return normalizeHostVNode(
    createBaseVNode({
      type,
      props: { ...props },
      children,
      runtime: runtime as Runtime,
      raw: true,
    }),
  );
}

export const h: HFactory = (
  type: string | Component<any, any>,
  props: object | null,
  ...children: Child[]
): VNode => {
  assertHProps(type, props);
  return createVNode(defaultCreateHooks, type, props, children);
};

export const raw = (type: string, props: Props | null, ...children: Child[]): VNode =>
  createRawVNode(type, props, children);
