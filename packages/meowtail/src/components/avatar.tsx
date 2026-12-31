import { defineStyleProps, type ThemedProps } from "meowcss/meowjsx";
import { h, type Props, type Context } from "meowjsx";
import { mapSignal, signal, type MaybeSignal } from "meowjsx/signal";

import { partAttributes } from "../internal/part-attributes";
import { avatarOptions } from "./avatar.options";
export { avatarOptions } from "./avatar.options";

export interface AvatarProps extends Props, ThemedProps<typeof avatarOptions> {
  /** Used for initials and the default accessible name. */
  name: string;
  /** Live when a Signal; initials stay visible until the image loads. */
  src?: MaybeSignal<string | undefined>;
  /** Overrides the accessible name; an empty string marks the avatar decorative. */
  alt?: string;
  className?: Props["className"];
}

export function initialsFromName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "?";
  if (parts.length === 1) {
    const word = parts[0]!;
    const first = Array.from(word);
    return first.slice(0, 2).join("").toUpperCase();
  }
  const leading = Array.from(parts[0]!)[0];
  const next = Array.from(parts[1]!)[0];
  return `${leading ?? ""}${next ?? ""}`.toUpperCase() || "?";
}

/** A face or the initials that remain while the image is missing or fails to load. */
export function Avatar(
  { name, src, alt, className, size: _size, ...props }: AvatarProps,
  context: Context<typeof Avatar>,
) {
  const attributes = partAttributes([context.parts.root, props.ref], props);
  const state = signal<"loading" | "loaded" | "error">("loading");
  const decorative = alt === "";
  let image: HTMLImageElement | undefined;
  const check = (element: HTMLImageElement) => {
    if (!element.getAttribute("src")) state.value = "error";
    else if (!element.complete) state.value = "loading";
    else state.value = element.naturalWidth > 0 ? "loaded" : "error";
  };
  const sync = () => {
    if (image) check(image);
  };
  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : alt || name}
      aria-hidden={decorative ? "true" : undefined}
      {...props}
      {...attributes}
      className={className}
      ref={[context.parts.root, props.ref]}
    >
      <span aria-hidden="true" ref={[context.parts.initials]}>
        {initialsFromName(name)}
      </span>
      {src ? (
        <img
          src={src}
          alt=""
          hidden={mapSignal(state, (value) => value !== "loaded")}
          referrerPolicy="no-referrer"
          onLoad={sync}
          onError={sync}
          ref={[
            context.parts.image,
            (element: HTMLImageElement) => {
              image = element;
              const Observer = element.ownerDocument.defaultView?.MutationObserver;
              const observer = Observer ? new Observer(sync) : undefined;
              observer?.observe(element, { attributeFilter: ["src"] });
              check(element);
              return () => {
                image = undefined;
                observer?.disconnect();
              };
            },
          ]}
        />
      ) : null}
    </span>
  );
}
Avatar.meta = {
  name: "avatar",
  parts: ["root", "image", "initials"],
  style: defineStyleProps(avatarOptions, { defaults: { size: "default" } }),
} as const;
