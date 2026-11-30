import { h, type Child, type LifecycleScope, type Props, type Runtime } from "meowjsx";

/** The host identity for overlays that are opened outside a component tree. */
export interface OverlayHostController {
  readonly kind: "overlay-host";
}
interface HostBinding {
  runtime: Runtime;
  mounted: boolean;
}
const bindings = new WeakMap<OverlayHostController, HostBinding>();

/** Create one host per application runtime. */
export function createOverlayHost(): OverlayHostController {
  return Object.freeze({ kind: "overlay-host" as const });
}
export interface OverlayHostProps extends Props {
  host: OverlayHostController;
  children?: Child;
}
/** Establish the runtime owner used by the overlay queue. */
export function OverlayHost(
  { host, children, ref, ...props }: OverlayHostProps,
  context: LifecycleScope,
) {
  return (
    <div
      {...props}
      data-overlay-host=""
      ref={[
        ref,
        () => {
          const binding = bindings.get(host);
          if (binding && (binding.runtime !== context.runtime || binding.mounted))
            throw new Error("An overlay host may only be mounted once in its owning runtime");
          bindings.set(host, { runtime: context.runtime, mounted: true });
          return () => {
            const current = bindings.get(host);
            if (current && current.runtime === context.runtime) current.mounted = false;
          };
        },
      ]}
    >
      {children}
    </div>
  );
}
