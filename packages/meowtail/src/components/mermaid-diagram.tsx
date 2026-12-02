import { createContext, h, useContext, type Child, type Props, type Context } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { Button } from "./button";
import { copyTextToClipboard } from "../clipboard";
import { createPartScope, type PartProps } from "../internal/part-scope";

/** Bounds on what one diagram may cost; rendering is synchronous on the main thread. */
export interface MermaidDiagramLimits {
  /** Longest source accepted, in characters. */
  source?: number;
  /** Largest SVG produced, in characters. */
  output?: number;
  /** Most edges a graph may have. */
  edges?: number;
}

export interface MermaidDiagramLabels {
  /** The source fallback's accessible name. Defaults to "Diagram source". */
  source?: string;
  /** The copy action's text. Defaults to "Copy source". */
  copy?: string;
  /** The feedback after a copy. Defaults to "Copied". */
  copied?: string;
  /** The feedback when copying fails. Defaults to a manual-copy hint. */
  copyFailed?: string;
  /** The error shown when a diagram fails without a message. */
  drawFailed?: string;
}

export interface MermaidDiagramProps extends Props {
  /** Mermaid source. A Signal re-renders the diagram in place. */
  source: MaybeSignal<string>;
  title?: never;
  caption?: never;
  actions?: never;
  /**
   * Zoom and pan controls: `"auto"` shows them only when the diagram is larger than its frame.
   * Fixed for the mount.
   */
  zoom?: boolean | "auto";
  /** Tighter or looser bounds than the defaults (50,000 source characters, 2,000 edges). */
  limits?: MermaidDiagramLimits;
  /** Hosts may supply a clipboard implementation; the default uses the browser clipboard. */
  onCopy?: (source: string) => Promise<void>;
  /** Live built-in copy: the source name, the copy action, its feedback and the drawing error. */
  labels?: MaybeSignal<MermaidDiagramLabels>;
}

const diagramScope = createPartScope<Context<typeof MermaidDiagram>["parts"]>("MermaidDiagram");
const diagramState = createContext<{ copyButton: Child } | null>(null);

type Mounted = { update(text: string, options?: object): void; destroy(): void; error: unknown };

/**
 * A Mermaid diagram drawn as themed SVG by Pele, with an optional title and a Copy source
 * action. Before the client mounts it, and when the source cannot be drawn, it shows the source
 * itself; links, images and icons inside diagrams are off, so untrusted text draws safely.
 */
export function MermaidDiagram(
  { source, zoom = "auto", limits, onCopy, labels, children, ...props }: MermaidDiagramProps,
  context: Context<typeof MermaidDiagram>,
) {
  // "source" until the first drawing lands, so server output and slow loads read as text.
  const state = signal<"source" | "ready" | "error">("source");
  const words = derived(() => ({
    source: "Diagram source",
    copy: "Copy source",
    copied: "Copied",
    copyFailed: "Copy failed; select the source and copy it manually.",
    drawFailed: "This diagram could not be drawn.",
    ...unwrap(labels),
  }));
  const errorText = signal("");
  const copying = signal(false);
  const feedback = signal("");
  const options = {
    links: false,
    images: false,
    zoom,
    limit: limits?.source ?? 50_000,
    maxEdges: limits?.edges ?? 2_000,
    ...(limits?.output === undefined ? {} : { outputLimit: limits.output }),
  };
  let canvas: HTMLElement | undefined;
  let mounted: Mounted | undefined;
  let version = 0;
  let disposed = false;
  context.onCleanup(() => {
    disposed = true;
    mounted?.destroy();
    mounted = undefined;
  });

  const fail = (error: unknown) => {
    errorText.value =
      error instanceof Error && error.message ? error.message : words.value.drawFailed;
    state.value = "error";
  };

  const draw = async (text: string) => {
    const current = ++version;
    try {
      // Loaded on first draw: the engine and each diagram type stay out of the host bundle.
      const pele = await import("pele/lazy");
      await pele.load(pele.detectType(text));
      // A newer source or an unmount while loading wins; this result is dropped.
      if (disposed || current !== version || !canvas) return;
      let failed: unknown;
      const onError = (error: unknown) => {
        failed = error ?? new Error(words.value.drawFailed);
      };
      // Pele sizes text by an option, not by CSS; the canvas carries the theme's body size.
      const fontSize = Number.parseFloat(getComputedStyle(canvas).fontSize) || undefined;
      const drawing = { ...options, fontSize, onError };
      if (mounted) mounted.update(text, drawing);
      else mounted = pele.mount(canvas, text, drawing) as Mounted;
      const error = failed ?? mounted.error;
      if (error) fail(error);
      else state.value = "ready";
    } catch (error) {
      if (!disposed && current === version) fail(error);
    }
  };

  context.effect(() => {
    const text = unwrap(source);
    if (canvas) void draw(text);
  });

  const copy = async () => {
    if (copying.value) return;
    copying.value = true;
    feedback.value = "";
    const text = unwrap(source);
    try {
      if (onCopy) await onCopy(text);
      else await copyTextToClipboard(text);
      if (!disposed) feedback.value = words.value.copied;
    } catch {
      if (!disposed) feedback.value = words.value.copyFailed;
    } finally {
      if (!disposed) copying.value = false;
    }
  };

  return (
    <figure
      {...props}
      data-source={derived(() => (state.value === "source" ? "" : undefined))}
      data-ready={derived(() => (state.value === "ready" ? "" : undefined))}
      data-error={derived(() => (state.value === "error" ? "" : undefined))}
      ref={[context.parts.root, props.ref]}
    >
      <diagramScope.Provider value={context.parts}>
        <diagramState.Provider
          value={{
            copyButton: (
              <Button variant="quiet" size="small" disabled={copying} onClick={copy}>
                {derived(() => words.value.copy)}
              </Button>
            ),
          }}
        >
          {[
            <figcaption ref={[context.parts.header]}>
              {children ?? <MermaidDiagramActions />}
            </figcaption>,
            <div
              ref={[
                context.parts.canvas,
                (element: HTMLElement) => {
                  canvas = element;
                  void draw(unwrap(source));
                  return () => {
                    canvas = undefined;
                  };
                },
              ]}
            ></div>,
            <p
              role={"status"}
              hidden={derived(() => state.value !== "error")}
              ref={[context.parts.error]}
            >
              {errorText}
            </p>,
            <pre
              tabIndex={0}
              aria-label={derived(() => words.value.source)}
              hidden={derived(() => state.value === "ready")}
              ref={[context.parts.source]}
            >
              {source}
            </pre>,
            <span aria-live={"polite"} ref={[context.parts.feedback]}>
              {feedback}
            </span>,
          ]}
        </diagramState.Provider>
      </diagramScope.Provider>
    </figure>
  );
}
MermaidDiagram.meta = {
  name: "mermaid-diagram",
  parts: ["root", "header", "title", "caption", "actions", "feedback", "canvas", "source", "error"],
} as const;

/** The diagram's name at the start of the header. */
export function MermaidDiagramTitle(props: PartProps) {
  return diagramScope.part("title", "span", props);
}
/** A quiet supporting line for the name. */
export function MermaidDiagramCaption(props: PartProps) {
  return diagramScope.part("caption", "span", props);
}
/**
 * Host buttons or links, followed by the built-in Copy source action. Children of a
 * `MermaidDiagram` replace its default header, so compose the title, caption and this part there.
 */
export function MermaidDiagramActions({ children, ...props }: PartProps) {
  const state = useContext(diagramState);
  if (!state) throw new Error("MermaidDiagram parts require MermaidDiagram");
  return diagramScope.part("actions", "div", { ...props, children: [children, state.copyButton] });
}
