import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { h, defaultRuntime, createRuntime } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer, renderToHtml } from "meowjsx/web";
import { ChatProcess } from "../../../src/chat/process";
import { AssistantView } from "../../../src/chat/assistant";
import { AssistantQuestionView } from "../../../src/chat/assistant-question";
import { ChatToolCall } from "../../../src/chat/tool-call";
import {
  NavigationRail,
  NavigationRailDrawer,
  NavigationRailItem,
  NavigationRailItemIcon,
  NavigationRailItemLabel,
  NavigationRailSection,
  NavigationRailSectionLabel,
  NavigationRailSectionShortcut,
  NavigationRailSectionItems,
} from "../../../src/components/navigation-rail";
import {
  ProcessGroup,
  ProcessGroupBody,
  ProcessGroupStatus,
  ProcessGroupSummary,
  ProcessGroupTitle,
  ProcessGroupTrailing,
} from "../../../src/components/process-group";
import {
  ProcessStep,
  ProcessStepLabel,
  ProcessStepMeta,
} from "../../../src/components/process-step";
import { Badge } from "../../../src/components/badge";
import { Tag } from "../../../src/components/tag";
import {
  WorkCard,
  WorkCardIcon,
  WorkCardCopy,
  WorkCardTitle,
  WorkCardStatus,
  WorkCardStatusLabel,
  WorkCardDetail,
  WorkCardAction,
} from "../../../src/components/work-card";
import { createMeowtail } from "../../../src/registry/factory";

defaultRuntime.use(createMeowtail());

test("counts use Badge and paths use Tag with separate style axes", () => {
  const html = renderToHtml(
    <div>
      <Badge size="small" variant="outline" tone="warning">
        1
      </Badge>
      <Tag variant="mono">docs/ui.md</Tag>
    </div>,
  );
  expect(html).toContain("<span");
  expect(html).toContain('data-option-badge-variant="outline"');
  expect(html).toContain('data-option-badge-tone="warning"');
  expect(html).toContain('data-option-tag-variant="mono"');
});

test("process group keeps native details and one row per step", () => {
  const html = renderToHtml(
    <ProcessGroup open>
      <ProcessGroupSummary>
        <ProcessGroupTitle>{"Process · 2 steps"}</ProcessGroupTitle>
        <ProcessGroupStatus>{"Completed"}</ProcessGroupStatus>
        <ProcessGroupTrailing>{"4.2s"}</ProcessGroupTrailing>
      </ProcessGroupSummary>
      <ProcessGroupBody>
        <ProcessStep>
          <ProcessStepLabel>Read file</ProcessStepLabel>
          <ProcessStepMeta>1.1s</ProcessStepMeta>
        </ProcessStep>
      </ProcessGroupBody>
    </ProcessGroup>,
  );
  expect(html).toContain("<details");
  expect(html).toContain("<summary");
  expect(html).toContain(" open");
  expect(html).toContain("Process · 2 steps");
  expect(html).toContain("1.1s");
  expect(html).toContain("4.2s");
});

test("work card is one native button with a status dot and an open affordance", () => {
  const html = renderToHtml(
    <WorkCard status="returned">
      <WorkCardIcon />
      <WorkCardCopy>
        <WorkCardTitle>Organize records</WorkCardTitle>
        <WorkCardStatus>
          <WorkCardStatusLabel>In progress</WorkCardStatusLabel>
          <WorkCardDetail>1 outcome linked</WorkCardDetail>
        </WorkCardStatus>
      </WorkCardCopy>
      <WorkCardAction />
    </WorkCard>,
  );
  expect(html.startsWith("<button")).toBe(true);
  expect(html).toContain('type="button"');
  expect(html).toContain('data-status="returned"');
  expect(html).toContain("1 outcome linked");
  expect(html).toContain("Details");
});

test("rail items are routes or actions and keep the current location semantic", () => {
  const route = renderToHtml(
    <NavigationRailItem current render={(props) => <a {...props} href="/records" />}>
      <NavigationRailItemIcon>i</NavigationRailItemIcon>
      <NavigationRailItemLabel>Memory and knowledge</NavigationRailItemLabel>
    </NavigationRailItem>,
  );
  expect(route.startsWith("<a")).toBe(true);
  expect(route).toContain('aria-current="page"');
  expect(route).toContain('data-current=""');
  const action = renderToHtml(
    <NavigationRailItem>
      <NavigationRailItemIcon>i</NavigationRailItemIcon>
      <NavigationRailItemLabel>Settings</NavigationRailItemLabel>
    </NavigationRailItem>,
  );
  expect(action.startsWith("<button")).toBe(true);
  expect(action).not.toContain("aria-current");
});

test("rail section folds into a shortcut while keeping all destinations in the document", () => {
  const html = renderToHtml(
    <NavigationRail aria-label="Main navigation">
      <NavigationRailDrawer>
        <NavigationRailSection>
          <NavigationRailSectionLabel id="extensions-label">Extensions</NavigationRailSectionLabel>
          <NavigationRailSectionShortcut>
            <NavigationRailItem render={(props) => <a {...props} href="/extensions" />}>
              Extensions
            </NavigationRailItem>
          </NavigationRailSectionShortcut>
          <NavigationRailSectionItems>
            <NavigationRailItem
              render={(props) => <a {...props} href="/extensions?view=channels" />}
            >
              Communication
            </NavigationRailItem>
          </NavigationRailSectionItems>
        </NavigationRailSection>
      </NavigationRailDrawer>
    </NavigationRail>,
  );
  expect(html).toContain('aria-label="Main navigation"');
  expect(html).toContain('href="/extensions"');
  expect(html).toContain('href="/extensions?view=channels"');
  expect(html).toContain('role="group"');
  expect(html).toContain('aria-labelledby="extensions-label"');
});

test("process disclosures follow signal changes and retain native interaction when omitted", async () => {
  const dom = new Window();
  for (const key of ["document", "HTMLElement", "Element", "Node"]) {
    Object.defineProperty(globalThis, key, {
      value: (dom as unknown as Record<string, unknown>)[key],
      configurable: true,
      writable: true,
    });
  }
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const groupOpen = signal(false);
  const processOpen = signal(false);
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = createWebRenderer(runtime).render(
    <div>
      <ProcessGroup open={groupOpen}>
        <ProcessGroupSummary>
          <ProcessGroupTitle>{"Group"}</ProcessGroupTitle>
        </ProcessGroupSummary>
        <ProcessGroupBody>Step</ProcessGroupBody>
      </ProcessGroup>
      <ChatProcess summary="Process" open={processOpen}>
        Step
      </ChatProcess>
      <ProcessGroup>
        <ProcessGroupSummary>
          <ProcessGroupTitle>{"Native"}</ProcessGroupTitle>
        </ProcessGroupSummary>
        <ProcessGroupBody>Step</ProcessGroupBody>
      </ProcessGroup>
    </div>,
    host,
  );
  const [group, process, native] = Array.from(host.querySelectorAll("details"));
  expect(group!.open).toBe(false);
  expect(process!.open).toBe(false);
  groupOpen.value = true;
  processOpen.value = true;
  await Promise.resolve();
  expect(group!.open).toBe(true);
  expect(process!.open).toBe(true);
  groupOpen.value = false;
  processOpen.value = false;
  await Promise.resolve();
  expect(group!.open).toBe(false);
  expect(process!.open).toBe(false);
  native!.open = true;
  expect(native!.open).toBe(true);
  mounted.unmount();
  host.remove();
});

test("tool call labels update after mount", async () => {
  const dom = new Window();
  for (const key of ["document", "HTMLElement", "Element", "Node"]) {
    Object.defineProperty(globalThis, key, {
      value: (dom as unknown as Record<string, unknown>)[key],
      configurable: true,
      writable: true,
    });
  }
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const labels = signal({ input: "Input one", emptyInput: "Empty one", retry: "Retry one" });
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = createWebRenderer(runtime).render(
    <ChatToolCall tool="Tool" input="" onRetry={() => {}} labels={labels} />,
    host,
  );
  expect(host.textContent).toContain("Empty one");
  labels.value = { input: "Input two", emptyInput: "Empty two", retry: "Retry two" };
  await Promise.resolve();
  expect(host.textContent).toContain("Input two");
  expect(host.textContent).toContain("Empty two");
  expect(host.textContent).toContain("Retry two");
  mounted.unmount();
  host.remove();
});

test("assistant history reports its open and closed states", async () => {
  const dom = new Window();
  for (const key of [
    "document",
    "HTMLElement",
    "Element",
    "Node",
    "ResizeObserver",
    "MutationObserver",
  ]) {
    Object.defineProperty(globalThis, key, {
      value: (dom as unknown as Record<string, unknown>)[key],
      configurable: true,
      writable: true,
    });
  }
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = createWebRenderer(runtime).render(
    <AssistantView
      id="assistant-test"
      messages={[
        {
          id: "ask",
          role: "user",
          author: "You",
          parts: [{ id: "text", kind: "text", text: "Question" }],
        },
      ]}
    />,
    host,
  );
  const history = host.querySelector('[data-slot="assistant-view-history"]')!;
  expect(history.hasAttribute("data-open")).toBe(false);
  const trigger =
    host.querySelector<HTMLElement>("[aria-controls]") ??
    host.querySelector<HTMLElement>('[aria-label="History"]');
  expect(trigger).not.toBeNull();
  trigger!.click();
  await Promise.resolve();
  expect(history.hasAttribute("data-open")).toBe(true);
  trigger!.click();
  await Promise.resolve();
  expect(history.hasAttribute("data-open")).toBe(false);
  mounted.unmount();
  host.remove();
});

test("assistant question labels update without replacing the answer", async () => {
  const dom = new Window();
  for (const key of ["document", "HTMLElement", "Element", "Node"]) {
    Object.defineProperty(globalThis, key, {
      value: (dom as unknown as Record<string, unknown>)[key],
      configurable: true,
      writable: true,
    });
  }
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const labels = signal({ answer: "Answer one", answerPlaceholder: "Write one" });
  const question = signal({ id: "q", title: "Question", state: "open" as const });
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = createWebRenderer(runtime).render(
    <AssistantQuestionView value={question} labels={labels} onAnswer={() => {}} />,
    host,
  );
  const answer = host.querySelector("textarea")!;
  expect(answer.getAttribute("aria-label")).toBe("Answer one: Question");
  labels.value = { answer: "Answer two", answerPlaceholder: "Write two" };
  await Promise.resolve();
  expect(host.querySelector("textarea")).toBe(answer);
  expect(answer.getAttribute("aria-label")).toBe("Answer two: Question");
  expect(answer.placeholder).toBe("Write two");
  mounted.unmount();
  host.remove();
});

test("work card parts allow host-selected elements while retaining the work status", () => {
  const html = renderToHtml(
    <WorkCard status="waiting" render={(props) => <a {...props} href="/work" />}>
      <WorkCardTitle render={(props) => <em {...props} />}>Review</WorkCardTitle>
      <WorkCardStatus>
        <WorkCardStatusLabel>Waiting for input</WorkCardStatusLabel>
      </WorkCardStatus>
      <WorkCardAction>Open</WorkCardAction>
    </WorkCard>,
  );
  expect(html.startsWith("<a")).toBe(true);
  expect(html).toContain('href="/work"');
  expect(html).not.toContain('type="button"');
  expect(html).toContain('<em data-slot="work-card-title"');
  expect(html).toContain('data-status="waiting"');
  expect(html).toContain("Waiting for input");
});

test("process parts forward render bindings and keep native disclosure", () => {
  const html = renderToHtml(
    <ProcessGroup open render={(props) => <details {...props} />}>
      <ProcessGroupSummary render={(props) => <summary {...props} />}>
        <ProcessGroupTitle render={(props) => <b {...props} />}>Tasks</ProcessGroupTitle>
        <ProcessGroupStatus render={(props) => <em {...props} />}>Ready</ProcessGroupStatus>
        <ProcessGroupTrailing render={(props) => <small {...props} />}>2s</ProcessGroupTrailing>
      </ProcessGroupSummary>
      <ProcessGroupBody render={(props) => <div {...props} />}>Body</ProcessGroupBody>
    </ProcessGroup>,
  );
  expect(html).toContain('data-slot="process-group"');
  expect(html).toContain('data-slot="process-group-summary"');
  expect(html).toContain('<b data-slot="process-group-title">Tasks</b>');
  expect(html).toContain('<em data-slot="process-group-status">Ready</em>');
  expect(html).toContain('<small aria-hidden="true" data-slot="process-group-trailing">2s</small>');
  expect(html).toContain('<div data-slot="process-group-body">Body</div>');
});
