import { type RegisteredComponent, type Runtime, type RuntimePlugin } from "meowjsx";
import { createStylePropsPlugin } from "meowcss/meowjsx";

export type MeowtailRegisteredComponent = RegisteredComponent;

export interface MeowtailOptions {
  readonly components: readonly MeowtailRegisteredComponent[];
}

/** Creates the shared style-props adapter for an explicit component selection. */
export function createMeowtail({ components }: MeowtailOptions): RuntimePlugin {
  return { ...createStylePropsPlugin(), name: "meowtail", components };
}

/** Installs the shared style-props adapter and explicit component selection. */
export function installMeowtail(options: MeowtailOptions, runtime: Runtime): () => void {
  return runtime.use(createMeowtail(options));
}
