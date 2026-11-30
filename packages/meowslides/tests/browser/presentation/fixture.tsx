import { createRuntime, h, type Child, type Context, type VNode } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { Button, createMeowtail, meowtailComponents } from "meowtail";
import { applyTheme, mountStyles } from "meowcss/web";
import { presentationOptions, presentationTheme } from "meowslides/theme";
import {
  createMeowSlides,
  Presentation,
  PresentationAudio,
  PresentationVideo,
  Reveal,
  usePresentationActivity,
  type SlideDefinition,
  type SlidePosition,
  type PresentationTransitionEffect,
} from "meowslides";
import { createImageLoadingDeck } from "../../../../../examples/image-loading/deck";
import { imageLoadingCss } from "../../../../../examples/image-loading/styles";

interface DeckFacts {
  renders: Record<string, number>;
  disposed: number;
  ticks: number;
  nestedTicks: number;
  refs: string[];
  events: string[];
  nativeTime: number;
}

export interface PresentationTestAPI {
  jump(instance: number, position: SlidePosition): void;
  allow(instance: number, value: boolean): void;
  dispose(): void;
  facts(instance: number): DeckFacts & { position: SlidePosition; speed: number };
}

declare global {
  interface Window {
    presentationTest: PresentationTestAPI;
  }
}

function timers(
  { facts, nested }: { facts: DeckFacts; nested?: boolean },
  context: Context<typeof timers>,
) {
  const activity = usePresentationActivity();
  context.effect(() => {
    if (!activity.value) return;
    const timer = setInterval(() => {
      if (nested) facts.nestedTicks++;
      else facts.ticks++;
    }, 20);
    return () => clearInterval(timer);
  });
  context.onCleanup(() => facts.disposed++);
  return <span>{nested ? "Nested timer" : "Page timer"}</span>;
}
timers.meta = { name: "test-clock", parts: [] } as const;
const Clock = timers;

function createDeck(instance: number) {
  const query = new URL(location.href).searchParams;
  const transition = {
    effect: (query.get("transition") ?? "none") as PresentationTransitionEffect,
    speed: "slow" as const,
  };
  const position = signal<SlidePosition>({
    slideId: query.get("slide") ?? "experiment",
    step: Number(query.get("step") ?? 0),
  });
  const active = signal(query.get("active") !== "false");
  const speed = signal(30);
  const facts: DeckFacts = {
    renders: {},
    disposed: 0,
    ticks: 0,
    nestedTicks: 0,
    refs: [],
    events: [],
    nativeTime: 0,
  };
  const rendered = (id: string, child: () => Child) => {
    facts.renders[id] = (facts.renders[id] ?? 0) + 1;
    return child();
  };
  const slides: SlideDefinition[] = [
    {
      id: "experiment",
      title: "Experiment",
      steps: 3,
      render: ({ step }) =>
        rendered("experiment", () => (
          <section data-fixture-slide="experiment">
            <h2>Experiment content</h2>
            <Clock facts={facts} />
            <label>
              Network speed
              <input
                aria-label="Network speed"
                type="range"
                min="1"
                max="101"
                value={speed}
                onInput={(event: Event) => {
                  speed.value = Number((event.currentTarget as HTMLInputElement).value);
                }}
              />
            </label>
            <output aria-label="Experiment result">
              {mapSignal(speed, (value) => `Speed ${value}`)}
            </output>
            <p aria-label="Current step">{step}</p>
            <button type="button" onClick={() => position.set({ slideId: "discussion", step: 0 })}>
              Visit discussion
            </button>
            <Reveal at={2} transition={transition}>
              <button type="button">Revealed action</button>
            </Reveal>
            <Reveal at={3} transition={transition} data-testid="outer-reveal">
              <Reveal at={1} transition={transition} data-testid="inner-reveal">
                <button type="button">Nested action</button>
                <Clock facts={facts} nested />
              </Reveal>
            </Reveal>
          </section>
        )),
    },
    {
      id: "media",
      title: "Media",
      render: () =>
        rendered("media", () => (
          <section data-fixture-slide="media">
            <h2>Media content</h2>
            <PresentationVideo
              src="/silence.wav"
              label="Evidence recording"
              ref={(element: HTMLVideoElement) => {
                facts.refs.push(element.tagName);
                return () => {
                  facts.nativeTime = element.currentTime;
                  facts.refs.push("released");
                };
              }}
              onLoadedMetadata={(event: Event) => {
                facts.events.push(`metadata:${(event.currentTarget as HTMLElement).tagName}`);
                (event.currentTarget as HTMLMediaElement).currentTime = facts.nativeTime;
              }}
              onTimeUpdate={(event: Event) => {
                facts.nativeTime = (event.currentTarget as HTMLMediaElement).currentTime;
              }}
              onPause={(event: Event) => {
                facts.events.push(`pause:${(event.currentTarget as HTMLElement).tagName}`);
                facts.nativeTime = (event.currentTarget as HTMLMediaElement).currentTime;
              }}
              onEnded={() => facts.events.push("ended")}
            />
            <button type="button" onClick={() => position.set({ slideId: "discussion", step: 0 })}>
              Visit discussion
            </button>
          </section>
        )),
    },
    {
      id: "discussion",
      title: "Discussion",
      render: () =>
        rendered("discussion", () => (
          <section data-fixture-slide="discussion">
            <h2>Discussion content</h2>
            <output aria-label="Shared result">
              {mapSignal(speed, (value) => `Speed ${value}`)}
            </output>
            <button type="button" onClick={() => position.set({ slideId: "experiment", step: 0 })}>
              Return to experiment
            </button>
            <button type="button" onClick={() => position.set({ slideId: "media", step: 0 })}>
              Return to media
            </button>
          </section>
        )),
    },
  ];
  return {
    position,
    active,
    speed,
    facts,
    node: (
      <Presentation
        title={`${instance === 0 ? "First" : "Second"} test deck`}
        position={position}
        active={active}
        transition={transition}
        slides={slides}
        soundtrack={<PresentationAudio src="/silence.wav" label="Test soundtrack" />}
      />
    ),
  };
}

const root = document.querySelector<HTMLElement>("#test-root")!;
const query = new URL(location.href).searchParams;
if (query.get("chrome") === "single") root.style.height = "100dvh";
if (query.get("host") === "narrow") root.style.width = "390px";
const removeStyles = mountStyles(document, presentationTheme.cssText + imageLoadingCss);
const scheme = query.get("scheme");
const removeTheme = applyTheme(
  root,
  presentationTheme,
  scheme === "light" || scheme === "dark" ? presentationOptions.select({ scheme }) : undefined,
);
const decks = [createDeck(0), createDeck(1)];
let content: Child =
  query.get("chrome") === "single" ? decks[0]!.node : decks.map((deck) => deck.node);
if (new URL(location.href).searchParams.get("sample") === "reordered") {
  const talk = createImageLoadingDeck({
    initialPosition: { slideId: "experiment", step: 3 },
    speed: 71,
    active: false,
  });
  const view = talk.view as VNode;
  const slides = view.props.slides as readonly SlideDefinition[];
  const reordered = [
    slides.find((slide) => slide.id === "experiment")!,
    ...slides.filter((slide) => slide.id !== "experiment"),
  ];
  content = { ...view, props: { ...view.props, slides: reordered } };
}
if (query.get("chrome") === "long") {
  root.style.height = "100dvh";
  const deck = decks[0]!.node as VNode;
  const slides = deck.props.slides as readonly SlideDefinition[];
  content = {
    ...deck,
    props: {
      ...deck.props,
      title:
        "A long presentation title / A realistic title for checking that the outline and toolbar shrink",
      slides: slides.map((slide, index) => ({
        ...slide,
        title:
          index === 0
            ? "A long multi-line slide title / keeps the complete outline name while the toolbar remains usable"
            : `${slide.title} — ${"UnbrokenSlideTitle".repeat(12)}`,
      })),
    },
  };
}
const web = createWebRenderer(
  createRuntime({
    plugins: [createMeowtail({ components: meowtailComponents }), createMeowSlides()],
  }),
);
const mounted = web.render(content, root);
const referenceRoot = document.createElement("div");
referenceRoot.hidden = true;
referenceRoot.inert = true;
root.append(referenceRoot);
const reference = web.render(
  <Button id="fixture-style-reference" variant="outline">
    Reference content control
  </Button>,
  referenceRoot,
);
window.presentationTest = {
  jump(instance, position) {
    decks[instance]!.position.set(position);
  },
  allow(instance, value) {
    decks[instance]!.active.set(value);
  },
  facts(instance) {
    const deck = decks[instance]!;
    return { ...deck.facts, position: deck.position.value, speed: deck.speed.value };
  },
  dispose() {
    mounted.unmount();
    reference.unmount();
    referenceRoot.remove();
    removeTheme();
    removeStyles();
  },
};
