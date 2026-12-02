import { expect, test } from "bun:test";
import { Window } from "happy-dom";
import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { AssistantComposer } from "../../../src/chat/assistant-composer";
import { AssistantView } from "../../../src/chat/assistant";
import type { AssistantDraft } from "../../../src/chat/assistant-types";
import { PromptInput } from "../../../src/chat/prompt-input";
import { Checkbox, CheckboxInput, CheckboxLabel } from "../../../src/components/checkbox";
import {
  RadioGroup,
  RadioGroupItem,
  RadioGroupItemLabel,
  RadioGroupLabel,
} from "../../../src/components/radio-group";
import {
  Select,
  SelectContent,
  SelectIndicator,
  SelectList,
  SelectTrigger,
  SelectValue,
} from "../../../src/components/select";
import { CodeBlock } from "../../../src/components/code-block";
import {
  MetaRow,
  MetaRowItem,
  MetaRowLabel,
  MetaRowProgress,
} from "../../../src/components/meta-row";
import { SidebarMenuButton, SidebarMenuLabel } from "../../../src/components/sidebar-menu-button";
import {
  NumberInput,
  NumberInputDecrement,
  NumberInputControl,
  NumberInputIncrement,
} from "../../../src/components/number-input";
import { Toggle } from "../../../src/components/toggle";
import { Popover, PopoverTrigger, PopoverContent } from "../../../src/components/popover";
import {
  RiskConfirmation,
  RiskConfirmationAction,
} from "../../../src/components/risk-confirmation";
import {
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
} from "../../../src/components/alert-dialog";
import {
  SegmentedControl,
  SegmentedControlLabel,
  SegmentedControlList,
  SegmentedControlItem,
  SegmentedControlItemLabel,
} from "../../../src/components/segmented-control";
import {
  Slider,
  SliderControl,
  SliderTrack,
  SliderThumb,
  SliderValue,
} from "../../../src/components/slider";
import { Shimmer } from "../../../src/components/shimmer";
import {
  WorkCard,
  WorkCardCopy,
  WorkCardTitle,
  WorkCardStatus,
  WorkCardStatusLabel,
  WorkCardDetail,
} from "../../../src/components/work-card";
import {
  Timeline,
  TimelineItem,
  TimelineItemMarker,
  TimelineItemContent,
  TimelineItemHead,
  TimelineItemTitle,
  TimelineItemStatus,
} from "../../../src/components/timeline";
import type { WorkStatus } from "../../../src/components/status-dot";
import { createMeowtail } from "../../../src/registry";

const dom = new Window() as unknown as Record<string, unknown>;
for (const key of [
  "document",
  "HTMLElement",
  "HTMLInputElement",
  "HTMLTextAreaElement",
  "HTMLButtonElement",
  "Element",
  "Node",
  "ResizeObserver",
  "MutationObserver",
]) {
  Object.defineProperty(globalThis, key, {
    value: dom[key],
    configurable: true,
    writable: true,
  });
}

function mount(node: unknown) {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  const host = document.createElement("div");
  document.body.append(host);
  const mounted = createWebRenderer(runtime).render(node as never, host);
  return {
    host,
    unmount() {
      mounted.unmount();
      host.remove();
    },
  };
}

test("controlled false, zero, and empty string stay live after mount", async () => {
  const active = signal(false);
  const open = signal(false);
  const sliderValue = signal(0);
  const numberValue = signal<number | null>(0);
  const choice = signal("");
  const progress = signal<number | undefined>(0);
  const checked = signal(false);
  const acknowledged = signal(false);
  const view = mount(
    <div>
      <Toggle pressed={active}>Filter</Toggle>
      <Popover id="reactive-popover" open={open} defaultOpen>
        <PopoverTrigger render={(bindings) => <button {...bindings}>Open</button>} />
        <PopoverContent keepMounted>Panel</PopoverContent>
      </Popover>
      <Slider aria-label="Amount" value={sliderValue}>
        <SliderControl />
        <SliderTrack>
          <SliderThumb />
        </SliderTrack>
        <SliderValue />
      </Slider>
      <NumberInput aria-label="Number" value={numberValue}>
        <NumberInputDecrement />
        <NumberInputControl />
        <NumberInputIncrement />
      </NumberInput>
      <Select
        items={[
          { value: "", label: "None" },
          { value: "alpha", label: "Alpha" },
        ]}
        value={choice}
      >
        <SelectTrigger>
          <SelectValue />
          <SelectIndicator />
        </SelectTrigger>
        <SelectContent>
          <SelectList />
        </SelectContent>
      </Select>
      <MetaRow>
        <MetaRowItem>
          <MetaRowLabel>Ready</MetaRowLabel>
        </MetaRowItem>
        <MetaRowProgress value={progress} />
      </MetaRow>
      <Checkbox checked={checked} defaultChecked>
        <CheckboxInput />
        <CheckboxLabel>Save</CheckboxLabel>
      </Checkbox>
      <RiskConfirmation id="reactive-risk" open={false} acknowledged={acknowledged}>
        <AlertDialogContent keepMounted>
          <AlertDialogTitle>Confirm</AlertDialogTitle>
          <AlertDialogDescription>This cannot be undone.</AlertDialogDescription>
          <RiskConfirmationAction>Continue</RiskConfirmationAction>
        </AlertDialogContent>
      </RiskConfirmation>
    </div>,
  );

  const pill = view.host.querySelector("[data-slot='toggle']")!;
  const trigger = view.host.querySelector("#reactive-popover-trigger")!;
  const range = view.host.querySelector<HTMLInputElement>("input[type='range']")!;
  const number = view.host.querySelector<HTMLInputElement>("[data-slot='number-input-control']")!;
  const caption = view.host.querySelector("[data-slot='select-value']")!;
  const checkbox = view.host.querySelector<HTMLInputElement>("[data-slot='checkbox-input']")!;
  const confirm = [...view.host.querySelectorAll("button")].find(
    (button) => button.textContent === "Continue",
  )!;

  expect(pill.hasAttribute("data-pressed")).toBe(false);
  expect(trigger.getAttribute("aria-expanded")).toBe("false");
  expect(range.value).toBe("0");
  expect(view.host.querySelector("[data-slot='slider-value']")!.textContent).toBe("0");
  expect(number.value).toBe("0");
  expect(caption.textContent).toBe("None");
  expect(view.host.querySelector("[role='progressbar']")!.getAttribute("aria-valuenow")).toBe("0");
  expect(checkbox.checked).toBe(false);
  expect(confirm.disabled).toBe(true);

  active.value = true;
  sliderValue.value = 25;
  numberValue.value = null;
  choice.value = "alpha";
  progress.value = undefined;
  checked.value = true;
  acknowledged.value = true;
  await Promise.resolve();

  expect(pill.hasAttribute("data-pressed")).toBe(true);
  expect(range.value).toBe("25");
  expect(view.host.querySelector("[data-slot='slider-value']")!.textContent).toBe("25");
  expect(number.value).toBe("");
  expect(caption.textContent).toBe("Alpha");
  expect(view.host.querySelector("[role='progressbar']")).toBeNull();
  expect(checkbox.checked).toBe(true);
  expect(confirm.disabled).toBe(false);
  view.unmount();
});

test("segmented control, navigation, and shimmer follow later signal values", async () => {
  const selected = signal("left");
  const active = signal(false);
  const view = mount(
    <div>
      <SegmentedControl id="reactive-segment" value={selected} onValueChange={() => {}}>
        <SegmentedControlLabel>{"Side"}</SegmentedControlLabel>
        <SegmentedControlList>
          <SegmentedControlItem value="left">
            <SegmentedControlItemLabel>{"Left"}</SegmentedControlItemLabel>
          </SegmentedControlItem>
          <SegmentedControlItem value="right">
            <SegmentedControlItemLabel>{"Right"}</SegmentedControlItemLabel>
          </SegmentedControlItem>
        </SegmentedControlList>
      </SegmentedControl>
      <SidebarMenuButton current={active}>
        <SidebarMenuLabel>Inbox</SidebarMenuLabel>
      </SidebarMenuButton>
      <Shimmer active={active}>Working</Shimmer>
      <RadioGroup value={selected}>
        <RadioGroupLabel>Mode</RadioGroupLabel>
        <RadioGroupItem value="left">
          <RadioGroupItemLabel>Left</RadioGroupItemLabel>
        </RadioGroupItem>
        <RadioGroupItem value="right">
          <RadioGroupItemLabel>Right</RadioGroupItemLabel>
        </RadioGroupItem>
      </RadioGroup>
    </div>,
  );
  const radios = [...view.host.querySelectorAll<HTMLInputElement>("input[type='radio']")];
  expect(radios.map((radio) => radio.checked)).toEqual([true, false, true, false]);
  expect(
    view.host.querySelector("[data-slot='sidebar-menu-button']")!.getAttribute("aria-current"),
  ).toBeNull();
  expect(view.host.querySelector("[data-slot='shimmer']")!.hasAttribute("data-pending")).toBe(
    false,
  );

  selected.value = "right";
  active.value = true;
  await Promise.resolve();

  expect(radios.map((radio) => radio.checked)).toEqual([false, true, false, true]);
  expect(
    view.host.querySelector("[data-slot='sidebar-menu-button']")!.getAttribute("aria-current"),
  ).toBe("page");
  expect(view.host.querySelector("[data-slot='shimmer']")!.hasAttribute("data-pending")).toBe(true);
  view.unmount();
});

test("composer keeps the same field, draft, and caret while surrounding signals change", async () => {
  const draft = signal<AssistantDraft>({ text: "hello", attachments: [] });
  const models = signal([{ value: "alpha", label: "Alpha" }]);
  const disabled = signal(false);
  const view = mount(
    <div>
      <PromptInput labels={{ input: "Plain draft" }} value={draft.value.text} disabled={disabled} />
      <AssistantComposer
        options={{
          messages: [],
          draft,
          onDraftChange: (next) => {
            draft.value = next;
          },
          models,
          disabled,
        }}
      />
    </div>,
  );
  const fields = [...view.host.querySelectorAll<HTMLTextAreaElement>("textarea")];
  expect(fields).toHaveLength(2);
  const [plain, assistant] = fields as [HTMLTextAreaElement, HTMLTextAreaElement];
  plain.focus();
  plain.setSelectionRange(1, 4);
  assistant.focus();
  assistant.setSelectionRange(1, 4);

  models.value = [
    { value: "alpha", label: "Alpha" },
    { value: "beta", label: "Beta" },
  ];
  await Promise.resolve();

  expect(view.host.querySelectorAll("textarea")[1]).toBe(assistant);
  expect(assistant.value).toBe("hello");
  expect(document.activeElement).toBe(assistant);
  expect(assistant.selectionStart).toBe(1);
  expect(assistant.selectionEnd).toBe(4);

  disabled.value = true;
  await Promise.resolve();
  expect(view.host.querySelectorAll("textarea")[0]).toBe(plain);
  expect(view.host.querySelectorAll("textarea")[1]).toBe(assistant);
  expect(plain.value).toBe("hello");
  expect(assistant.value).toBe("hello");
  expect(plain.disabled).toBe(true);
  expect(assistant.disabled).toBe(true);
  expect(view.host.querySelector<HTMLButtonElement>("button[type='submit']")!.disabled).toBe(true);

  disabled.value = false;
  draft.value = { text: "", attachments: [] };
  await Promise.resolve();
  expect(assistant.value).toBe("");
  expect(assistant.disabled).toBe(false);
  expect(plain.value).toBe("hello");
  view.unmount();
});

test("code block keeps wrap state when its code signal changes", async () => {
  const code = signal("const value = 1;");
  const view = mount(<CodeBlock code={code} language="typescript" />);
  const root = view.host.querySelector("figure")!;
  const wrap = [...view.host.querySelectorAll("button")].find(
    (button) => button.getAttribute("aria-label") === "Soft wrap",
  )!;
  wrap.click();
  await Promise.resolve();
  expect(wrap.getAttribute("aria-pressed")).toBe("true");

  code.value = "const value = 2;";
  await Promise.resolve();
  expect(view.host.querySelector("figure")).toBe(root);
  expect(wrap.getAttribute("aria-pressed")).toBe("true");
  expect(view.host.textContent).toContain("const value = 2;");
  view.unmount();
});

test("an Assistant process badge follows later states without remounting", async () => {
  const process = (state: "running" | "success", statusText: string) => [
    {
      id: "reply",
      role: "assistant" as const,
      author: "Assistant",
      parts: [
        {
          id: "process",
          kind: "process" as const,
          title: "Review process",
          status: state,
          statusText,
          steps: [],
        },
      ],
    },
  ];
  const messages = signal(process("running", "1 of 3"));
  const view = mount(<AssistantView messages={messages} readOnly />);
  const badge = () =>
    view.host.querySelector('[data-slot="process-group-status"] [data-slot="status"]');
  const first = badge();
  expect(first?.getAttribute("data-status")).toBe("running");
  expect(first?.textContent).toContain("Running");
  expect(view.host.textContent).toContain("1 of 3");
  messages.value = process("success", "3 steps");
  await Promise.resolve();
  expect(badge()).toBe(first);
  expect(first?.getAttribute("data-status")).toBe("success");
  expect(view.host.textContent).toContain("3 steps");
  view.unmount();
});

test("work card and timeline follow one work status without inventing their visible fact", async () => {
  const status = signal<WorkStatus>("returned");
  const view = mount(
    <div>
      <WorkCard status={status}>
        <WorkCardCopy>
          <WorkCardTitle>Review</WorkCardTitle>
          <WorkCardStatus>
            <WorkCardStatusLabel>Backend returned; reply pending</WorkCardStatusLabel>
          </WorkCardStatus>
        </WorkCardCopy>
      </WorkCard>
      <Timeline>
        <TimelineItem status={status}>
          <TimelineItemMarker />
          <TimelineItemContent>
            <TimelineItemHead>
              <TimelineItemTitle>{"Review"}</TimelineItemTitle>
              <TimelineItemStatus>{"Host fact"}</TimelineItemStatus>
            </TimelineItemHead>
          </TimelineItemContent>
        </TimelineItem>
      </Timeline>
    </div>,
  );
  const card = view.host.querySelector('[data-slot="work-card"]')!;
  const item = view.host.querySelector('[data-slot="timeline-item"]')!;
  const dot = item.querySelector('[data-slot="status-dot"]')!;
  expect(card.getAttribute("data-status")).toBe("returned");
  expect(item.getAttribute("data-status")).toBe("returned");
  expect(card.textContent).toContain("Backend returned; reply pending");
  status.value = "running";
  await Promise.resolve();
  expect(card.getAttribute("data-status")).toBe("running");
  expect(item.getAttribute("data-status")).toBe("running");
  expect(dot.getAttribute("data-halo")).toBe("true");
  status.value = "success";
  await Promise.resolve();
  expect(dot.getAttribute("data-halo")).toBeNull();
  expect(card.textContent).toContain("Backend returned; reply pending");
  view.unmount();
});

test("work card keeps its live host facts separate from status and hides empty details", async () => {
  const status = signal<WorkStatus>("returned");
  const label = signal("Backend returned; reply pending");
  const detail = signal("");
  const view = mount(
    <WorkCard status={status}>
      <WorkCardCopy>
        <WorkCardTitle>Review</WorkCardTitle>
        <WorkCardStatus>
          <WorkCardStatusLabel>{label}</WorkCardStatusLabel>
          <WorkCardDetail>{detail}</WorkCardDetail>
        </WorkCardStatus>
      </WorkCardCopy>
    </WorkCard>,
  );
  const card = view.host.querySelector('[data-slot="work-card"]')!;
  const dot = card.querySelector('[data-slot="status-dot"]')!;
  const extra = card.querySelector('[data-slot="work-card-detail"]')!;
  expect(extra.hasAttribute("hidden")).toBe(true);
  status.value = "running";
  detail.value = "One outcome linked";
  await Promise.resolve();
  expect(card.getAttribute("data-status")).toBe("running");
  expect(dot.getAttribute("data-status")).toBe("running");
  expect(extra.hasAttribute("hidden")).toBe(false);
  expect(extra.textContent).toBe("One outcome linked");
  expect(card.textContent).toContain("Backend returned; reply pending");
  label.value = "Reviewing";
  detail.value = "";
  await Promise.resolve();
  expect(extra.hasAttribute("hidden")).toBe(true);
  expect(card.textContent).toContain("Reviewing");
  view.unmount();
});
