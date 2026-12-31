import { claimRealmModule } from "./realm";
import { Fragment as defaultFragment, createVNode, defaultCreateHooks } from "./vnode";
import type { Child, ElementType, FragmentComponent, Key, Props, Runtime, VNode } from "./types";

claimRealmModule("jsx-runtime", {});

export interface JSXRuntime {
  Fragment: FragmentComponent;
  jsx: JSXFactory;
  jsxs: JSXFactory;
  jsxDEV: JSXDevFactory;
}

export type JSXFactory = (type: ElementType, props: Props | null, key?: Key) => VNode;
export type JSXDevFactory = (
  type: ElementType,
  props: Props | null,
  key?: Key,
  isStaticChildren?: boolean,
  source?: unknown,
  self?: unknown,
) => VNode;

type CreateJSXNode = (type: ElementType, props: Props | null, children: Child[]) => VNode;

function createJSX(
  create: CreateJSXNode,
  type: ElementType,
  props: Props | null,
  key?: Key,
): VNode {
  const { children, ...rest } = props ?? {};
  if (key !== undefined) rest.key = key;
  return create(type, rest as Props, children === undefined ? [] : [children]);
}

// Automatic JSX already builds a plain props object, so it creates VNodes without the h guard.
const createDefaultNode: CreateJSXNode = (type, props, children) =>
  createVNode(defaultCreateHooks, type, props as object | null, children);

export function createJSXRuntime(runtime: Runtime): JSXRuntime {
  const create: CreateJSXNode = (type, props, children) =>
    runtime.h(type as any, props as any, ...children);
  const jsx: JSXFactory = (type, props, key) => createJSX(create, type, props, key);
  const jsxDEV: JSXDevFactory = (type, props, key) => createJSX(create, type, props, key);
  return {
    Fragment: runtime.Fragment,
    jsx,
    jsxs: jsx,
    jsxDEV,
  };
}

export const Fragment: FragmentComponent = defaultFragment;
export const jsx: JSXFactory = (type, props, key) => createJSX(createDefaultNode, type, props, key);
export const jsxs: JSXFactory = jsx;
export const jsxDEV: JSXDevFactory = jsx;
