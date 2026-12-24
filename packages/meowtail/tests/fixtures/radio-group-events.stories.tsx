import { h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  RadioGroup,
  RadioGroupItem,
  RadioGroupItemLabel,
  RadioGroupLabel,
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemLabel,
  SegmentedControlLabel,
  SegmentedControlList,
} from "meowtail";

/** Regression fixture for native keyboard event semantics on RadioGroup and SegmentedControl. */
export const RadioGroupNativeEventsStory = defineStory({
  id: "radio-group-native-events",
  title: "RadioGroup native keyboard events",
  render: () => {
    const uncontrolledLog = signal<string[]>([]);
    const controlledValue = signal<string | null>("draft");
    const controlledReadOnly = signal(false);
    const controlledLog = signal<string[]>([]);
    const silentValue = signal<string | null>("alpha");
    const silentLog = signal<string[]>([]);
    const segmentedValue = signal<string | null>("list");
    const segmentedReadOnly = signal(false);
    const segmentedLog = signal<string[]>([]);
    return (
      <div>
        <form data-testid="uncontrolled-form">
          <RadioGroup
            name="uncontrolled"
            defaultValue="one"
            onValueChange={(value, details) => {
              uncontrolledLog.value = [
                ...uncontrolledLog.value,
                `${value}:${details.reason}:${details.source}:${details.event?.type ?? "none"}`,
              ];
            }}
          >
            <RadioGroupLabel>Uncontrolled group</RadioGroupLabel>
            <RadioGroupItem value="one">
              <RadioGroupItemLabel>One</RadioGroupItemLabel>
            </RadioGroupItem>
            <RadioGroupItem value="skip" disabled>
              <RadioGroupItemLabel>Skip</RadioGroupItemLabel>
            </RadioGroupItem>
            <RadioGroupItem value="two">
              <RadioGroupItemLabel>Two</RadioGroupItemLabel>
            </RadioGroupItem>
          </RadioGroup>
          <Button type="reset">Reset uncontrolled</Button>
          <output data-testid="uncontrolled-log">
            {mapSignal(uncontrolledLog, (entries) => entries.join(","))}
          </output>
        </form>

        <form data-testid="controlled-form">
          <RadioGroup
            name="controlled"
            value={controlledValue}
            readOnly={controlledReadOnly}
            onValueChange={(value, details) => {
              controlledLog.value = [
                ...controlledLog.value,
                `${value}:${details.reason}:${details.source}:${details.event?.type ?? "none"}`,
              ];
              if (value === "blocked") details.cancel();
              else controlledValue.value = value;
            }}
          >
            <RadioGroupLabel>Controlled group</RadioGroupLabel>
            <RadioGroupItem value="draft">
              <RadioGroupItemLabel>Draft</RadioGroupItemLabel>
            </RadioGroupItem>
            <RadioGroupItem value="review">
              <RadioGroupItemLabel>Review</RadioGroupItemLabel>
            </RadioGroupItem>
            <RadioGroupItem value="blocked">
              <RadioGroupItemLabel>Blocked</RadioGroupItemLabel>
            </RadioGroupItem>
          </RadioGroup>
          <Button
            type="button"
            onClick={() => (controlledReadOnly.value = !controlledReadOnly.value)}
          >
            Toggle controlled read-only
          </Button>
          <output data-testid="controlled-log">
            {mapSignal(controlledLog, (entries) => entries.join(","))}
          </output>
        </form>

        <form data-testid="silent-form">
          <RadioGroup
            name="silent"
            value={silentValue}
            onValueChange={(value, details) => {
              silentLog.value = [
                ...silentLog.value,
                `${value}:${details.reason}:${details.source}:${details.event?.type ?? "none"}`,
              ];
            }}
          >
            <RadioGroupLabel>Silent reject group</RadioGroupLabel>
            <RadioGroupItem value="alpha">
              <RadioGroupItemLabel>Alpha</RadioGroupItemLabel>
            </RadioGroupItem>
            <RadioGroupItem value="beta">
              <RadioGroupItemLabel>Beta</RadioGroupItemLabel>
            </RadioGroupItem>
          </RadioGroup>
          <output data-testid="silent-log">
            {mapSignal(silentLog, (entries) => entries.join(","))}
          </output>
        </form>

        <form data-testid="disabled-form">
          <RadioGroup name="disabled-group" defaultValue="first" disabled>
            <RadioGroupLabel>Disabled group</RadioGroupLabel>
            <RadioGroupItem value="first">
              <RadioGroupItemLabel>First</RadioGroupItemLabel>
            </RadioGroupItem>
            <RadioGroupItem value="second">
              <RadioGroupItemLabel>Second</RadioGroupItemLabel>
            </RadioGroupItem>
          </RadioGroup>
        </form>

        <form data-testid="segmented-controlled-form">
          <SegmentedControl
            name="segmented-controlled"
            value={segmentedValue}
            readOnly={segmentedReadOnly}
            onValueChange={(value, details) => {
              segmentedLog.value = [
                ...segmentedLog.value,
                `${value}:${details.reason}:${details.source}:${details.event?.type ?? "none"}`,
              ];
              if (value === "blocked") details.cancel();
              else segmentedValue.value = value;
            }}
          >
            <SegmentedControlLabel>Controlled view</SegmentedControlLabel>
            <SegmentedControlList>
              <SegmentedControlItem value="list">
                <SegmentedControlItemLabel>List</SegmentedControlItemLabel>
              </SegmentedControlItem>
              <SegmentedControlItem value="disabled" disabled>
                <SegmentedControlItemLabel>Disabled</SegmentedControlItemLabel>
              </SegmentedControlItem>
              <SegmentedControlItem value="grid">
                <SegmentedControlItemLabel>Grid</SegmentedControlItemLabel>
              </SegmentedControlItem>
              <SegmentedControlItem value="blocked">
                <SegmentedControlItemLabel>Blocked</SegmentedControlItemLabel>
              </SegmentedControlItem>
            </SegmentedControlList>
          </SegmentedControl>
          <Button
            type="button"
            onClick={() => (segmentedReadOnly.value = !segmentedReadOnly.value)}
          >
            Toggle segmented read-only
          </Button>
          <output data-testid="segmented-log">
            {mapSignal(segmentedLog, (entries) => entries.join(","))}
          </output>
        </form>

        <form data-testid="segmented-uncontrolled-form">
          <SegmentedControl name="segmented-uncontrolled" defaultValue="day">
            <SegmentedControlLabel>Range</SegmentedControlLabel>
            <SegmentedControlList>
              <SegmentedControlItem value="day">
                <SegmentedControlItemLabel>Day</SegmentedControlItemLabel>
              </SegmentedControlItem>
              <SegmentedControlItem value="week">
                <SegmentedControlItemLabel>Week</SegmentedControlItemLabel>
              </SegmentedControlItem>
            </SegmentedControlList>
          </SegmentedControl>
          <Button type="reset">Reset range</Button>
        </form>
      </div>
    );
  },
});
