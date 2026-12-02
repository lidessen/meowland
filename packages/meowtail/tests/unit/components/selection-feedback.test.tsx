import { expect, test } from "bun:test";
import { createRuntime, h, type Props } from "meowjsx";
import { unwrap, signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { SegmentedControl } from "../../../src/components/segmented-control";
import {
  SegmentedControlLabel,
  SegmentedControlList,
  SegmentedControlItem,
  SegmentedControlItemLabel,
} from "../../../src/components/segmented-control";
import { TextShimmer } from "../../../src/components/text-shimmer";
import {
  RiskConfirmation,
  RiskConfirmationAction,
} from "../../../src/components/risk-confirmation";
import {
  AlertDialogContent,
  AlertDialogTitle,
  AlertDialogDescription,
} from "../../../src/components/alert-dialog";
test("segmented choices are radios and refuse disabled or unchanged requests", () => {
  const runtime = createRuntime();
  const inputs: Props[] = [];
  const values: string[] = [];
  runtime.use({
    render({ vnode }, next) {
      if (vnode.props.type === "radio") inputs.push(vnode.props);
      return next(vnode);
    },
  });
  const html = createWebRenderer(runtime).renderToHtml(
    <SegmentedControl
      id="choice"
      value="a"
      onValueChange={(value) => {
        if (value !== null) {
          values.push(value);
        }
      }}
    >
      <SegmentedControlLabel>{"Mode"}</SegmentedControlLabel>
      <SegmentedControlList>
        <SegmentedControlItem value="a">
          <SegmentedControlItemLabel>{"A"}</SegmentedControlItemLabel>
        </SegmentedControlItem>
        <SegmentedControlItem value="b" disabled={true}>
          <SegmentedControlItemLabel>{"B"}</SegmentedControlItemLabel>
        </SegmentedControlItem>
        <SegmentedControlItem value="c">
          <SegmentedControlItemLabel>{"C"}</SegmentedControlItemLabel>
        </SegmentedControlItem>
      </SegmentedControlList>
    </SegmentedControl>,
  );
  expect(html).not.toContain('role="tab"');
  expect(html).toContain("Mode");
  for (const input of inputs)
    (input.onChange as (event: Event) => void)({
      type: "change",
      currentTarget: { checked: true },
    } as unknown as Event);
  expect(values).toEqual(["c"]);
});
test("shimmer keeps its accessible text and marks the copy inert", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <TextShimmer text="Processing content" active />,
  );
  expect(html).toContain('data-pending=""');
  expect(html).toContain('aria-hidden="true"');
  expect(html).toContain("inert");
  expect(html.match(/Processing content/g)?.length).toBe(2);
});

test("external form and field name reach every segmented radio", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <SegmentedControl id="display" name="mode" form="owner" value="a" onValueChange={() => {}}>
      <SegmentedControlLabel>{"Mode"}</SegmentedControlLabel>
      <SegmentedControlList>
        <SegmentedControlItem value="a">
          <SegmentedControlItemLabel>{"A"}</SegmentedControlItemLabel>
        </SegmentedControlItem>
        <SegmentedControlItem value="b">
          <SegmentedControlItemLabel>{"B"}</SegmentedControlItemLabel>
        </SegmentedControlItem>
      </SegmentedControlList>
    </SegmentedControl>,
  );
  expect(html.match(/form="owner"/g)?.length).toBe(3);
  expect(html.match(/name="mode"/g)?.length).toBe(2);
});
test("nested shimmer fragments share one inert sweep", () => {
  const html = createWebRenderer(createRuntime()).renderToHtml(
    <TextShimmer active>
      <TextShimmer text="Checking" />
      {" · "}
      <TextShimmer text="src" />
    </TextShimmer>,
  );
  expect(html.match(/aria-hidden="true"/g)?.length).toBe(1);
  expect(html.match(/data-pending=""/g)?.length).toBe(1);
  expect(html.match(/Checking/g)?.length).toBe(2);
});
test("confirmation only reports confirm after host acknowledgement and while enabled", () => {
  const runtime = createRuntime();
  const buttons: Props[] = [];
  let confirmed = 0;
  const acknowledged = signal(false);
  const disabled = signal(false);
  runtime.use({
    render({ vnode }, next) {
      if (vnode.type === "button") buttons.push(vnode.props);
      return next(vnode);
    },
  });
  createWebRenderer(runtime).renderToHtml(
    <RiskConfirmation id="risk" open={false} acknowledged={acknowledged} disabled={disabled}>
      <AlertDialogContent keepMounted>
        <AlertDialogTitle>Confirm</AlertDialogTitle>
        <AlertDialogDescription>Description</AlertDialogDescription>
        <RiskConfirmationAction
          onClick={() => {
            confirmed++;
          }}
        >
          Continue
        </RiskConfirmationAction>
      </AlertDialogContent>
    </RiskConfirmation>,
  );
  const confirm = buttons.at(-1)!;
  const click = () =>
    (confirm.onClick as (event: Event) => void)(new Event("click", { cancelable: true }));
  expect(unwrap(confirm.disabled)).toBe(true);
  click();
  expect(confirmed).toBe(0);
  acknowledged.value = true;
  click();
  expect(confirmed).toBe(1);
  disabled.value = true;
  click();
  expect(confirmed).toBe(1);
});
