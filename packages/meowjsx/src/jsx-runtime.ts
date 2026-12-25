import { Fragment as defaultFragment, h as defaultH } from "./vnode";
import type { ElementType, FragmentComponent, HFactory, Key, Props, Runtime, VNode } from "./types";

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

function createJSX(factory: HFactory, type: ElementType, props: Props | null, key?: Key): VNode {
  const { children, ...rest } = props ?? {};
  if (key !== undefined) rest.key = key;
  return children === undefined
    ? factory(type as any, rest as any)
    : factory(type as any, rest as any, children);
}

export function createJSXRuntime(runtime: Runtime): JSXRuntime {
  const jsx: JSXFactory = (type, props, key) => createJSX(runtime.h, type, props, key);
  const jsxDEV: JSXDevFactory = (type, props, key) => createJSX(runtime.h, type, props, key);
  return {
    Fragment: runtime.Fragment,
    jsx,
    jsxs: jsx,
    jsxDEV,
  };
}

export const Fragment: FragmentComponent = defaultFragment;
export const jsx: JSXFactory = (type, props, key) => createJSX(defaultH, type, props, key);
export const jsxs: JSXFactory = jsx;
export const jsxDEV: JSXDevFactory = jsx;
