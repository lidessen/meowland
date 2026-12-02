/** The value an unmounted controller method returns, or a function that computes it per call. */
type Unmounted<Method> = Method extends (...args: infer Args) => infer Result
  ? Result | ((...args: Args) => Result)
  : never;

/**
 * What every method of a controller returns while no component is mounted: `false` for writes, the
 * empty value for reads, a settled result for a popup's `open`. Every method must be named, so a
 * method added to a controller type cannot silently lack a default.
 */
export type ControllerDefaults<Controller> = {
  [Key in keyof Controller]-?: Unmounted<Controller[Key]>;
};

export interface ControllerDefinition<Controller extends object, Binding extends Controller> {
  /** Creates a controller whose methods forward to the mounted binding, or return their default. */
  create(): Controller;
  /**
   * Binds the mounted implementation to `controller` and returns the function that unbinds it.
   * A controller binds one mount at a time: a second bind throws. Without a controller it does
   * nothing. Unbinding releases the controller only while it still holds this binding, so a late
   * cleanup never drops a newer mount's binding. `mounted` names the component in the error when
   * one controller factory serves several components.
   */
  bind(controller: Controller | undefined, binding: Binding, mounted?: string): () => void;
  /** The binding a mounted component registered for `controller`, for internal integrations. */
  get(controller: Controller): Binding | undefined;
}

/**
 * Defines the controller binding of one component: the controller object a host holds, the
 * mounted implementation bound to it, and the per-method defaults used while it is unmounted.
 * Components never copy the WeakMap, the unmounted fallbacks or the single-mount error.
 *
 * @param name The component's name, used in the single-mount error.
 * @param defaults The unmounted result of each controller method.
 */
export function defineController<
  Controller extends object,
  Binding extends Controller = Controller,
>(
  name: string,
  defaults: ControllerDefaults<Controller>,
): ControllerDefinition<Controller, Binding> {
  const bindings = new WeakMap<Controller, Binding>();
  const article = /^[AEIOU]/.test(name) ? "An" : "A";
  const keys = Object.keys(defaults) as (keyof Controller & string)[];
  return {
    create() {
      const controller = {} as Record<string, unknown>;
      for (const key of keys) {
        controller[key] = (...args: unknown[]) => {
          const bound = bindings.get(controller as Controller) as
            | Record<string, unknown>
            | undefined;
          const method = bound?.[key];
          if (typeof method === "function") return method.apply(bound, args);
          const fallback = (defaults as Record<string, unknown>)[key];
          return typeof fallback === "function" ? fallback(...args) : fallback;
        };
      }
      return controller as Controller;
    },
    bind(controller, binding, mounted = name) {
      if (!controller) return () => {};
      if (bindings.has(controller))
        throw new Error(`${article} ${name} controller can control one mounted ${mounted}`);
      bindings.set(controller, binding);
      return () => {
        if (bindings.get(controller) === binding) bindings.delete(controller);
      };
    },
    get: (controller) => bindings.get(controller),
  };
}
