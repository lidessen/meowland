import { defineController } from "./controller";

export type ScrollAreaVisibility = "auto" | "always" | "scroll" | "hover";
export type ScrollAreaAxis = "x" | "y";

export interface ScrollAreaController {
  scrollToEnd(options?: ScrollToOptions): boolean;
  scrollToStart(options?: ScrollToOptions): boolean;
  isAtEnd(): boolean;
  isAtStart(): boolean;
  isSticking(): boolean;
}

interface Binding extends ScrollAreaController {
  pauseFollowing(): void;
}

const configuredRealms = new WeakSet<typeof CSS>();
const maxScrollTop = (element: HTMLElement) =>
  Math.max(0, element.scrollHeight - element.clientHeight);

function registerGeometry(element: HTMLElement): void {
  const css = element.ownerDocument.defaultView?.CSS;
  if (!css?.registerProperty || configuredRealms.has(css)) return;
  for (const axis of ["x", "y"] as const) {
    for (const edge of ["start", "end"] as const) {
      css.registerProperty({
        name: `--scroll-area-overflow-${axis}-${edge}`,
        syntax: "<length>",
        inherits: false,
        initialValue: "0px",
      });
    }
    css.registerProperty({
      name: `--scroll-area-progress-${axis}`,
      syntax: "<number>",
      inherits: false,
      initialValue: "0",
    });
  }
  configuredRealms.add(css);
}

const scrollAreaController = defineController<ScrollAreaController, Binding>("ScrollArea", {
  scrollToEnd: false,
  scrollToStart: false,
  isAtEnd: true,
  isAtStart: true,
  isSticking: false,
});
const controllerConfiguration = new WeakMap<
  ScrollAreaController,
  { endThreshold: number; onUpdate: () => void; deferInitialPlacement?: boolean }
>();

/** Internal integration for compositions preserving their existing near-end behavior. */
export function configureScrollAreaForChat(
  controller: ScrollAreaController,
  onUpdate: () => void,
  options?: { deferInitialPlacement?: boolean },
) {
  controllerConfiguration.set(controller, { endThreshold: 24, onUpdate, ...options });
}

/** A reading action can temporarily suspend following without moving the viewport. */
export function pauseScrollAreaFollowing(controller: ScrollAreaController) {
  scrollAreaController.get(controller)?.pauseFollowing();
}
export function createScrollAreaController(): ScrollAreaController {
  return scrollAreaController.create();
}

/** The DOM-facing scrolling engine is owned by one mounted ScrollArea. */
export function createScrollAreaEngine(options: {
  type: ScrollAreaVisibility;
  scrollHideDelay: number;
  stickToEnd: boolean;
  controller?: ScrollAreaController;
}) {
  const configuration = options.controller
    ? controllerConfiguration.get(options.controller)
    : undefined;
  let root: HTMLElement | undefined;
  let viewport: HTMLElement | undefined;
  let content: HTMLElement | undefined;
  let observer: ResizeObserver | undefined;
  let timer: ReturnType<typeof setTimeout> | undefined;
  let scrolling = false;
  let hovered = false;
  let sticking = options.stickToEnd;
  let jumpingToEnd = false;
  let initialized = false;
  let oldAnchor = "";
  let oldAnchorPriority = "";
  let observedHeight = 0;
  let observedClientHeight = 0;
  let observedTop = 0;
  let cancelFocusScroll = () => {};
  let initialPlacementPending =
    options.stickToEnd && configuration?.deferInitialPlacement !== false;
  let cancelInitialFrame: (() => void) | undefined;
  const bars = new Map<ScrollAreaAxis, HTMLElement>();
  const thumbs = new Map<ScrollAreaAxis, HTMLElement>();
  const activeDrags = new Map<ScrollAreaAxis, () => void>();
  const atEnd = () =>
    !viewport ||
    viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop <=
      (configuration?.endThreshold ?? 1);
  const atStart = () => !viewport || viewport.scrollTop <= 1;
  const mark = (element: HTMLElement, attribute: string, value: boolean) => {
    if (typeof element.hasAttribute !== "function" || element.hasAttribute(attribute) !== value)
      element.toggleAttribute(attribute, value);
  };
  const update = () => {
    if (!viewport || !root) return;
    // Phase 1: read all layout geometry and direction before any DOM mutation.
    const { scrollTop, scrollLeft, scrollHeight, scrollWidth, clientHeight, clientWidth } =
      viewport;
    const xMax = Math.max(0, scrollWidth - clientWidth);
    const yMax = Math.max(0, scrollHeight - clientHeight);
    const x = Math.max(0, Math.min(xMax, Math.abs(scrollLeft)));
    const y = Math.max(0, Math.min(yMax, scrollTop));
    const barX = bars.get("x");
    const thumbX = thumbs.get("x");
    const barY = bars.get("y");
    const thumbY = thumbs.get("y");
    const trackX = barX && thumbX ? barX.clientWidth : 0;
    const trackY = barY && thumbY ? barY.clientHeight : 0;
    const isRtl =
      barX && thumbX && xMax > 0 ? getComputedStyle(viewport).direction === "rtl" : false;

    // Phase 2: write attributes, custom properties, and thumb transforms without further reads.
    mark(root, "data-scrollable-y", yMax > 0);
    mark(root, "data-scrollable-x", xMax > 0);
    mark(root, "data-at-x-start", x <= 1);
    mark(root, "data-at-x-end", xMax - x <= 1);
    mark(root, "data-at-y-start", y <= 1);
    mark(root, "data-at-y-end", yMax - y <= 1);
    mark(root, "data-scrolling", scrolling);
    mark(root, "data-sticking", sticking);
    for (const [axis, start, end, max, bar, thumb, trackSize] of [
      ["x", x, xMax - x, xMax, barX, thumbX, trackX],
      ["y", y, yMax - y, yMax, barY, thumbY, trackY],
    ] as const) {
      root.style.setProperty(`--scroll-area-overflow-${axis}-start`, `${start}px`);
      root.style.setProperty(`--scroll-area-overflow-${axis}-end`, `${end}px`);
      root.style.setProperty(`--scroll-area-progress-${axis}`, String(max ? start / max : 0));
      if (bar) {
        const visible =
          max > 0 &&
          (options.type === "always" ||
            options.type === "auto" ||
            (options.type === "scroll" && scrolling) ||
            (options.type === "hover" && (hovered || scrolling)));
        mark(bar, "data-visible", visible);
        const hiddenText = String(!visible);
        if (
          typeof bar.getAttribute !== "function" ||
          bar.getAttribute("aria-hidden") !== hiddenText
        )
          bar.setAttribute("aria-hidden", hiddenText);
        if (thumb) {
          const clientSize = axis === "y" ? clientHeight : clientWidth;
          const totalSize = axis === "y" ? scrollHeight : scrollWidth;
          const thumbSize = Math.min(
            trackSize,
            Math.max(20, totalSize ? (trackSize * clientSize) / totalSize : trackSize),
          );
          const progress = max ? ((trackSize - thumbSize) * start) / max : 0;
          const offset = axis === "x" && isRtl ? trackSize - thumbSize - progress : progress;
          thumb.style.setProperty(axis === "y" ? "height" : "width", `${thumbSize}px`);
          thumb.style.transform =
            axis === "y" ? `translateY(${offset}px)` : `translateX(${offset}px)`;
        }
      }
    }
    configuration?.onUpdate();
  };
  const finishInitialPlacement = () => {
    initialPlacementPending = false;
    cancelInitialFrame?.();
    cancelInitialFrame = undefined;
  };
  const followEnd = (target: HTMLElement) => {
    const view = initialPlacementPending ? target.ownerDocument.defaultView : undefined;
    if (!view) {
      target.scrollTop = maxScrollTop(target);
      return;
    }
    if (cancelInitialFrame || target.scrollHeight <= target.clientHeight) return;

    // WebKit can move the Assistant transcript after a scroll written during initial layout.
    const frame = view.requestAnimationFrame(() => resize(true));
    cancelInitialFrame = () => view.cancelAnimationFrame(frame);
  };
  const resize = (alignEnd = false) => {
    if (!viewport) return;
    if (viewport.scrollTop > maxScrollTop(viewport) + 1)
      viewport.scrollTop = maxScrollTop(viewport);
    const { clientHeight, scrollHeight, scrollTop } = viewport;
    const geometryChanged =
      !initialized || observedHeight !== scrollHeight || observedClientHeight !== clientHeight;
    if (initialPlacementPending && Math.abs(scrollTop) > 1) {
      // The reader or host placed the viewport before its first automatic scroll.
      finishInitialPlacement();
      sticking = atEnd();
    } else {
      if (alignEnd) finishInitialPlacement();
      if (initialized && options.stickToEnd && sticking && !jumpingToEnd) {
        // A resize can arrive before a pending scroll event. Preserve the reader's actual movement,
        // while treating a browser clamp caused by a smaller scroll range as layout, not input.
        const max = Math.max(0, scrollHeight - clientHeight);
        const clamped = Math.max(0, Math.min(observedTop, max));
        if (Math.abs(scrollTop - clamped) > 1) sticking = atEnd();
      }
      if (options.stickToEnd && sticking && (alignEnd || geometryChanged)) followEnd(viewport);
    }
    observedHeight = viewport.scrollHeight;
    observedClientHeight = viewport.clientHeight;
    observedTop = viewport.scrollTop;
    initialized = true;
    update();
  };
  const watch = () => {
    observer?.disconnect();
    if (typeof ResizeObserver !== "undefined") {
      observer = new ResizeObserver(() => resize());
      if (viewport) observer.observe(viewport);
      if (content) observer.observe(content);
    }
    resize();
  };
  const scroll = () => {
    if (!viewport) return;
    if (
      options.stickToEnd &&
      sticking &&
      (observedHeight !== viewport.scrollHeight || observedClientHeight !== viewport.clientHeight)
    ) {
      resize();
      return;
    }
    if (initialized && options.stickToEnd) {
      if (!jumpingToEnd) sticking = atEnd();
      else if (atEnd()) jumpingToEnd = false;
    }
    observedTop = viewport.scrollTop;
    scrolling = true;
    clearTimeout(timer);
    timer = setTimeout(() => {
      scrolling = false;
      update();
    }, options.scrollHideDelay);
    update();
  };
  const enter = () => {
    hovered = true;
    update();
  };
  const leave = () => {
    hovered = false;
    update();
  };
  const userInput = () => {
    jumpingToEnd = false;
    cancelFocusScroll();
  };
  const keepEndOnBlur = () => {
    const view = viewport?.ownerDocument.defaultView;
    if (!view || !sticking || !atEnd()) return;
    // WebKit can shift a focused scroller as it loses focus, without resizing its content.
    cancelFocusScroll();
    const frame = view.requestAnimationFrame(() => {
      if (sticking && atEnd()) resize(true);
    });
    cancelFocusScroll = () => view.cancelAnimationFrame(frame);
  };
  const binding: Binding = {
    scrollToEnd: (settings) => {
      if (!viewport) return false;
      finishInitialPlacement();
      const bottom = viewport.scrollHeight - viewport.clientHeight;
      const xChanges = settings?.left !== undefined && settings.left !== viewport.scrollLeft;
      if (bottom - viewport.scrollTop <= 1 && sticking === options.stickToEnd && !xChanges)
        return false;
      sticking = options.stickToEnd;
      jumpingToEnd = options.stickToEnd;
      viewport.scrollTo({ ...settings, top: maxScrollTop(viewport) });
      observedTop = viewport.scrollTop;
      update();
      return true;
    },
    scrollToStart: (settings) => {
      if (!viewport) return false;
      finishInitialPlacement();
      const xChanges = settings?.left !== undefined && settings.left !== viewport.scrollLeft;
      if (atStart() && !sticking && !xChanges) return false;
      sticking = false;
      jumpingToEnd = false;
      viewport.scrollTo({ ...settings, top: 0 });
      observedTop = viewport.scrollTop;
      update();
      return true;
    },
    isAtEnd: atEnd,
    isAtStart: atStart,
    isSticking: () => sticking,
    pauseFollowing: () => {
      finishInitialPlacement();
      sticking = false;
      jumpingToEnd = false;
      update();
    },
  };
  const unbindController = scrollAreaController.bind(options.controller, binding);
  return {
    attachRoot(element: HTMLElement) {
      registerGeometry(element);
      root = element;
      const names = [
        "--scroll-area-overflow-x-start",
        "--scroll-area-overflow-x-end",
        "--scroll-area-overflow-y-start",
        "--scroll-area-overflow-y-end",
        "--scroll-area-progress-x",
        "--scroll-area-progress-y",
      ];
      const previous = names.map(
        (name) =>
          [
            name,
            element.style.getPropertyValue(name),
            element.style.getPropertyPriority(name),
          ] as const,
      );
      const stateNames = [
        "data-scrollable-y",
        "data-scrollable-x",
        "data-at-x-start",
        "data-at-x-end",
        "data-at-y-start",
        "data-at-y-end",
        "data-scrolling",
        "data-sticking",
      ];
      const previousStates = stateNames.map((name) => [name, element.getAttribute(name)] as const);
      element.addEventListener("pointerenter", enter);
      element.addEventListener("pointerleave", leave);
      update();
      return () => {
        element.removeEventListener("pointerenter", enter);
        element.removeEventListener("pointerleave", leave);
        for (const [name, value, priority] of previous) {
          if (value) element.style.setProperty(name, value, priority);
          else element.style.removeProperty(name);
        }
        for (const [name, value] of previousStates) {
          if (value === null) element.removeAttribute(name);
          else element.setAttribute(name, value);
        }
        if (root === element) root = undefined;
      };
    },
    attachViewport(element: HTMLElement) {
      viewport = element;
      if (options.stickToEnd) {
        oldAnchor = element.style.getPropertyValue("overflow-anchor");
        oldAnchorPriority = element.style.getPropertyPriority("overflow-anchor");
        element.style.setProperty("overflow-anchor", "none");
        element.addEventListener("blur", keepEndOnBlur);
      }
      element.addEventListener("scroll", scroll, { passive: true });
      for (const event of ["wheel", "touchstart", "pointerdown", "keydown"])
        element.addEventListener(event, userInput, { passive: true });
      watch();
      return () => {
        element.removeEventListener("scroll", scroll);
        for (const event of ["wheel", "touchstart", "pointerdown", "keydown"])
          element.removeEventListener(event, userInput);
        observer?.disconnect();
        if (options.stickToEnd) {
          finishInitialPlacement();
          element.removeEventListener("blur", keepEndOnBlur);
          cancelFocusScroll();
          if (oldAnchor) element.style.setProperty("overflow-anchor", oldAnchor, oldAnchorPriority);
          else element.style.removeProperty("overflow-anchor");
        }
        if (viewport === element) viewport = undefined;
      };
    },
    attachContent(element: HTMLElement) {
      content = element;
      watch();
      return () => {
        if (content === element) {
          content = undefined;
          watch();
        }
      };
    },
    attachBar(axis: ScrollAreaAxis, element: HTMLElement) {
      bars.set(axis, element);
      update();
      return () => {
        if (bars.get(axis) === element) bars.delete(axis);
      };
    },
    attachThumb(axis: ScrollAreaAxis, element: HTMLElement) {
      thumbs.set(axis, element);
      const property = axis === "y" ? "height" : "width";
      const originalSize = element.style.getPropertyValue(property);
      const originalSizePriority = element.style.getPropertyPriority(property);
      const originalTransform = element.style.getPropertyValue("transform");
      const originalTransformPriority = element.style.getPropertyPriority("transform");
      update();
      return () => {
        activeDrags.get(axis)?.();
        if (thumbs.get(axis) === element) thumbs.delete(axis);
        if (originalSize) element.style.setProperty(property, originalSize, originalSizePriority);
        else element.style.removeProperty(property);
        if (originalTransform)
          element.style.setProperty("transform", originalTransform, originalTransformPriority);
        else element.style.removeProperty("transform");
      };
    },
    drag(axis: ScrollAreaAxis, event: PointerEvent) {
      const bar = bars.get(axis);
      const thumb = thumbs.get(axis);
      const target = viewport;
      if (!bar || !thumb || !target || event.button !== 0) return;
      event.preventDefault();
      jumpingToEnd = false;
      const origin = axis === "y" ? event.clientY : event.clientX;
      const initial = axis === "y" ? target.scrollTop : target.scrollLeft;
      const track =
        axis === "y" ? bar.clientHeight - thumb.offsetHeight : bar.clientWidth - thumb.offsetWidth;
      const max =
        axis === "y"
          ? target.scrollHeight - target.clientHeight
          : target.scrollWidth - target.clientWidth;
      if (track <= 0 || max <= 0) return;
      if (axis === "y" && cancelInitialFrame) {
        finishInitialPlacement();
        sticking = false;
        update();
      }
      activeDrags.get(axis)?.();
      thumb.setPointerCapture(event.pointerId);
      const move = (next: PointerEvent) => {
        const delta = (axis === "y" ? next.clientY : next.clientX) - origin;
        if (axis === "y") target.scrollTop = initial + (delta * max) / track;
        else target.scrollLeft = initial + (delta * max) / track;
      };
      const stop = () => {
        thumb.removeEventListener("pointermove", move);
        thumb.removeEventListener("pointerup", stop);
        thumb.removeEventListener("pointercancel", stop);
        activeDrags.delete(axis);
      };
      activeDrags.set(axis, stop);
      thumb.addEventListener("pointermove", move);
      thumb.addEventListener("pointerup", stop);
      thumb.addEventListener("pointercancel", stop);
    },
    scrollToEnd: binding.scrollToEnd,
    refresh: () => resize(),
    dispose() {
      finishInitialPlacement();
      clearTimeout(timer);
      observer?.disconnect();
      for (const stop of activeDrags.values()) stop();
      unbindController();
    },
  };
}
