export { createAbortController, createAbortedSignal } from "./abort";
export type { AbortSignalLike, AbortControllerLike } from "./abort";
export { lazy, AsyncBoundary } from "./async";
export type { LazyComponent, AsyncBoundaryProps } from "./async";
export { createContext, useContext, type ContextScope, type ContextValue } from "./context";
export { keyed, type KeyedChild } from "./keyed";
export {
  composePartRef,
  createPartDescriptor,
  getPartMeta,
  isPartDescriptor,
  partSlot,
} from "./parts";
export type { PartDescriptor, RefBinding, RefCallback, RefCleanup } from "./parts";
import { isContextProvider } from "./context";
import { assertHProps } from "./guard";
import {
  createRenderer as createTargetRenderer,
  type RenderableComponent,
  type RenderableChild,
  type RenderableVNode,
  type RenderStrategy,
  type Renderer as TargetRenderer,
} from "./renderer";
import {
  addHook,
  createComponentNames,
  invokeComponent,
  removeHook,
  runRenderHooks,
  type HookEntry,
  type RuntimeState,
} from "./registry";
import {
  Fragment as defaultFragment,
  createFragment,
  createRawVNode,
  createVNode,
  defaultCreateHooks,
  h as defaultH,
  isFragment,
  raw as defaultRaw,
} from "./vnode";
import { disposeCleanups } from "./lifecycle";
import type {
  Child,
  Cleanup,
  Component,
  HFactory,
  PrepareContainerHook,
  CreateHook,
  FragmentComponent,
  Props,
  RenderHook,
  Runtime,
  RuntimeOptions,
  RuntimePlugin,
  RuntimePluginOption,
  RuntimeRendererOptions,
  RuntimeTargetHooks,
  VNode,
} from "./types";

// Public surface: runtime.ts stays the single entry point for these modules.
export type {
  Child,
  ClassValue,
  Cleanup,
  Component,
  ComponentMeta,
  ComponentAnnotation,
  ComponentToolMeta,
  ComponentReplacement,
  ComponentPartRef,
  ComponentRegistryMap,
  ComponentRenderContext,
  Context,
  CreateContext,
  CreateHook,
  Effect,
  ElementType,
  FragmentComponent,
  Key,
  LifecycleScope,
  MaybeSignal,
  MountResult,
  PrepareContainerHook,
  Props,
  ReadableSignal,
  RegisteredComponent,
  RegisteredComponentName,
  RegisteredComponentPart,
  RenderContext,
  RenderHook,
  ResolveComponentContext,
  ResolveComponentHook,
  Runtime,
  ContainerContext,
  RuntimeOptions,
  RuntimePlugin,
  RuntimePluginContext,
  RuntimePluginEnforce,
  RuntimePluginOption,
  RuntimePluginSetup,
  RuntimeRendererOptions,
  RuntimeTargetHooks,
  Signal,
  StyleObject,
  StyleScalar,
  StyleValue,
  Theme,
  ThemeContext,
  ThemeRule,
  ThemeRules,
  ThemeStyle,
  VNode,
  WritableSignal,
} from "./types";
export {
  batch,
  isAsyncIterable,
  isPromiseLike,
  derived,
  isSignal,
  mapSignal,
  signal,
  unwrap,
} from "./reactive";
export { createLifecycleScope } from "./lifecycle";
export { createThemePlugin, styleText } from "./style";

function isRuntimePluginArray(
  option: RuntimePluginOption,
): option is readonly RuntimePluginOption[] {
  return Array.isArray(option);
}

function replacementFor(state: RuntimeState, node: VNode): Component<any> | undefined {
  if (node.raw || typeof node.type !== "string") return undefined;
  return state.overrides.get(node.type);
}

interface SharedVNodeDefaults {
  createHooks: HookEntry<CreateHook>[];
  h: HFactory;
  raw: (type: string, props: Props | null, ...children: Child[]) => VNode;
  Fragment: FragmentComponent;
}

function createRuntimeInstance(options: RuntimeOptions, shared?: SharedVNodeDefaults): Runtime {
  const state: RuntimeState = {
    createHooks: shared ? shared.createHooks : [],
    renderHooks: [],
    resolveComponentHooks: [],
    containerHooks: [],
    overrides: new Map(Object.entries(options.overrides ?? {})),
  };

  const validateComponent = createComponentNames();
  const replacements = new Map<Component<any, any>, Component<any, any>>();
  const replaceComponent: Runtime["replaceComponent"] = (component, replacement) => {
    if (replacements.has(component))
      throw new Error(
        `meowjsx already has a replacement for ${component.meta?.name ?? component.name}`,
      );
    replacements.set(component, replacement);
    let active = true;
    return () => {
      if (!active) return;
      active = false;
      replacements.delete(component);
    };
  };
  for (const entry of options.replacements ?? [])
    replaceComponent(entry.component, entry.replacement);

  const runtime = {} as Runtime;
  // The cleanups each mount hook still owes, so uninstalling its plugin can release them.
  const activeMounts = new Map<HookEntry<PrepareContainerHook>, Set<Cleanup>>();

  const installPlugin = (plugin: RuntimePlugin): Cleanup => {
    let createEntry: HookEntry<CreateHook> | undefined;
    let renderEntry: HookEntry<RenderHook> | undefined;
    let active = true;
    const pluginCleanups: Cleanup[] = [];
    const contributionCleanups: Cleanup[] = [];
    const previousOverrides = new Map<string, Component<any> | undefined>();

    const registerPluginCleanup = (cleanup: Cleanup): void => {
      let disposed = false;
      const once: Cleanup = () => {
        if (disposed) return;
        disposed = true;
        cleanup();
      };

      if (!active) once();
      else pluginCleanups.push(once);
    };

    const disposePlugin: Cleanup = () => {
      if (!active) return;
      active = false;
      let firstError: unknown;

      try {
        disposeCleanups(pluginCleanups);
      } catch (error) {
        firstError = error;
      }

      try {
        disposeCleanups(contributionCleanups);
      } catch (error) {
        firstError ??= error;
      }

      if (firstError) throw firstError;
    };

    try {
      if (plugin.create) {
        const create = plugin.create;
        // Default VNode helpers do not reference defaultRuntime, so bind it when installing a hook.
        const handler: CreateHook = shared
          ? (context, next) =>
              create(context.runtime === undefined ? { ...context, runtime } : context, next)
          : create;
        createEntry = addHook(state.createHooks, handler, plugin.enforce);
        contributionCleanups.push(() => removeHook(state.createHooks, createEntry!));
      }
      if (plugin.render) {
        renderEntry = addHook(state.renderHooks, plugin.render, plugin.enforce);
        contributionCleanups.push(() => removeHook(state.renderHooks, renderEntry!));
      }
      if (plugin.prepareContainer) {
        const entry = addHook(state.containerHooks, plugin.prepareContainer, plugin.enforce);
        const owed = new Set<Cleanup>();
        activeMounts.set(entry, owed);
        contributionCleanups.push(() => {
          removeHook(state.containerHooks, entry);
          activeMounts.delete(entry);
        });
        // Runs before the hook is removed: a mount the plugin prepared does not outlive it.
        contributionCleanups.push(() => disposeCleanups([...owed]));
      }
      if (plugin.resolveComponent) {
        const entry = addHook(state.resolveComponentHooks, plugin.resolveComponent, plugin.enforce);
        contributionCleanups.push(() => removeHook(state.resolveComponentHooks, entry));
      }

      for (const entry of plugin.replacements ?? [])
        contributionCleanups.push(replaceComponent(entry.component, entry.replacement));

      for (const [name, replacement] of Object.entries(plugin.overrides ?? {})) {
        previousOverrides.set(name, state.overrides.get(name));
        state.overrides.set(name, replacement);
        contributionCleanups.push(() => {
          if (state.overrides.get(name) !== replacement) return;
          const previous = previousOverrides.get(name);
          if (previous) state.overrides.set(name, previous);
          else state.overrides.delete(name);
        });
      }

      const setupCleanup = plugin.setup?.({
        runtime,
        onCleanup: registerPluginCleanup,
      });
      if (setupCleanup) registerPluginCleanup(setupCleanup);
    } catch (error) {
      try {
        disposePlugin();
      } catch {
        // Preserve the setup/registration error; rollback is best-effort.
      }
      throw error;
    }

    return disposePlugin;
  };

  const use = (option: RuntimePluginOption): Cleanup => {
    if (!option) return () => {};
    if (isRuntimePluginArray(option)) {
      const disposals: Cleanup[] = [];
      try {
        for (const nested of option) disposals.push(use(nested));
      } catch (error) {
        try {
          disposeCleanups(disposals);
        } catch {
          // Preserve the plugin installation error; rollback is best-effort.
        }
        throw error;
      }

      let active = true;
      return () => {
        if (!active) return;
        active = false;
        disposeCleanups(disposals);
      };
    }
    return installPlugin(option);
  };

  const h: HFactory = shared
    ? shared.h
    : (type: string | Component<any, any>, props: object | null, ...children: Child[]): VNode => {
        assertHProps(type, props);
        return createVNode(state.createHooks, type, props, children, runtime);
      };

  const raw = shared
    ? shared.raw
    : (type: string, props: Props | null, ...children: Child[]): VNode =>
        createRawVNode(type, props, children, runtime);

  const Fragment: FragmentComponent = shared ? shared.Fragment : createFragment();
  const targetHooks: RuntimeTargetHooks = {
    invokeComponent(component, props, contextScope) {
      const declared = replacements.get(component);
      let selected = declared ?? component;
      for (const entry of declared ? [] : state.resolveComponentHooks) {
        const replacement = entry.handler({ component, props, runtime });
        if (replacement !== undefined) {
          selected = replacement;
          break;
        }
      }
      validateComponent(component);
      if (selected !== component) validateComponent(selected, component);
      return {
        ...invokeComponent(selected, props, runtime, contextScope),
        component: selected,
        semantic: isFragment(selected)
          ? "fragment"
          : isContextProvider(selected)
            ? "context-provider"
            : undefined,
      };
    },
    transformVNode: (vnode) => runRenderHooks(state, runtime, vnode),
    replacementFor: (vnode) => replacementFor(state, vnode),
    prepareContainer(container, target) {
      const acquired: Cleanup[] = [];
      try {
        for (const entry of state.containerHooks.slice()) {
          const cleanup = entry.handler({ runtime, container, target });
          if (typeof cleanup !== "function") continue;
          const owed = activeMounts.get(entry);
          let released = false;
          const once: Cleanup = () => {
            if (released) return;
            released = true;
            owed?.delete(once);
            cleanup();
          };
          owed?.add(once);
          acquired.push(once);
        }
      } catch (error) {
        try {
          disposeCleanups(acquired);
        } catch {
          // Preserve the mount hook's error; rollback is best-effort.
        }
        throw error;
      }
      let active = true;
      return () => {
        if (!active) return;
        active = false;
        disposeCleanups(acquired);
      };
    },
  };
  const createRenderer = <TNode>(
    strategy: RenderStrategy<TNode>,
    rendererOptions: RuntimeRendererOptions<TNode> = {},
  ): TargetRenderer<TNode> => {
    return createTargetRenderer(strategy, {
      invokeComponent(component, props, contextScope) {
        const invocation = targetHooks.invokeComponent(
          component as unknown as Component<any>,
          props as unknown as Props,
          contextScope,
        );
        return {
          child: invocation.child as unknown as RenderableChild,
          dispose: invocation.dispose,
          contextScope: invocation.contextScope,
          component: invocation.component as RenderableComponent,
          semantic: invocation.semantic,
        };
      },
      transformVNode(vnode) {
        return targetHooks.transformVNode(vnode as unknown as VNode) as unknown as RenderableVNode;
      },
      replacementFor(vnode) {
        return targetHooks.replacementFor(vnode as unknown as VNode) as
          | RenderableComponent
          | undefined;
      },
      onMount: rendererOptions.onMount,
      onError: rendererOptions.onError,
      observer: rendererOptions.observer,
    });
  };

  Object.assign(runtime, {
    h,
    raw,
    Fragment,
    targetHooks,
    createRenderer,
    replaceComponent,
    use,
  });

  for (const plugin of options.plugins ?? []) use(plugin);
  return runtime;
}

export function createRuntime(options: RuntimeOptions = {}): Runtime {
  return createRuntimeInstance(options);
}

export const defaultRuntime = /* @__PURE__ */ createRuntimeInstance(
  {},
  {
    createHooks: defaultCreateHooks,
    h: defaultH,
    raw: defaultRaw,
    Fragment: defaultFragment,
  },
);

export { Fragment, h, raw } from "./vnode";

export function useRuntime(plugin: RuntimePluginOption): Cleanup {
  return defaultRuntime.use(plugin);
}
