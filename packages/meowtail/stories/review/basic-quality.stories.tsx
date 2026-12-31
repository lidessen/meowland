import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Checkbox,
  CheckboxInput,
  CheckboxLabel,
  Select,
  SelectContent,
  SelectIndicator,
  SelectList,
  SelectTrigger,
  SelectValue,
  Inline,
  Input,
  NumberInput,
  NumberInputDecrement,
  NumberInputControl,
  NumberInputIncrement,
  SearchInput,
  SegmentedControl,
  SegmentedControlLabel,
  SegmentedControlList,
  SegmentedControlItem,
  SegmentedControlItemLabel,
  NativeSelect,
  NativeSelectOption,
  Switch,
  SwitchInput,
  SwitchTrack,
  SwitchThumb,
  SwitchLabel,
} from "meowtail";
import { PromptInput } from "meowtail/chat";
import { Icon } from "meowtail/icons";
import { Specimen } from "../specimen";

/**
 * Canonical control scene for the basic-quality audit: one-line text, icon/text
 * centers, symmetric block padding and the inline composer, in one place.
 * Stories are galleries; this is not a product page.
 */
export const BasicQualityControlsStory = defineStory({
  id: "basic-quality-controls",
  title: "Basic Quality · Control centers and symmetry",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Single-line controls and actions",
  description:
    "Checks the vertical center and top/bottom symmetry of single-line inputs, selects, button icons/text, and the inline composer on one screen; shared by visual review and geometry regressions.",
  covers: [
    "single-line field padding symmetry",
    "button text/icon center",
    "icon Button center",
    "Select trigger center",
    "inline composer center",
    "mixed single-line row height",
  ],
  render() {
    const choice = signal("current");
    const rowChoice = signal("current");
    const view = signal("list");
    return (
      <div className="workshop-stack" data-basic-quality-scene>
        <Specimen label="Single-line inputs and selects" align="start">
          <Input aria-label="Project name" defaultValue="Workspace" data-batch1="input" />
          <Input
            aria-label="Project name placeholder"
            placeholder="Project name"
            data-batch1="input-placeholder"
          />
          <NativeSelect aria-label="Current workspace" value="current" data-batch1="select">
            <NativeSelectOption value="current">Current workspace</NativeSelectOption>
            <NativeSelectOption value="new">New workspace</NativeSelectOption>
          </NativeSelect>
          <Select
            id="basic-quality-choice"
            aria-label="Select model"
            value={choice}
            onValueChange={(next) => {
              if (next !== null)
                ((value) => {
                  choice.value = value;
                })(next);
            }}
            data-batch1="choice-select"
            items={[
              { value: "current", label: "DeepSeek-V4-Pro" },
              { value: "fast", label: "DeepSeek-V4-Fast" },
            ]}
          >
            <SelectTrigger>
              <SelectValue />
              <SelectIndicator />
            </SelectTrigger>
            <SelectContent>
              <SelectList />
            </SelectContent>
          </Select>
        </Specimen>

        <Specimen label="One row of every single-line control" align="start">
          {/* Top-aligned on purpose: the row only lines up if every height agrees. */}
          <Inline gap="group" align="start" data-mixed-row>
            <Input aria-label="Filter name" placeholder="Name" />
            <SearchInput aria-label="Search files" placeholder="Search" />
            <NativeSelect aria-label="Status">
              <NativeSelectOption value="any-status">Any status</NativeSelectOption>
            </NativeSelect>
            <Select
              id="basic-quality-row-choice"
              aria-label="Owner"
              value={rowChoice}
              onValueChange={(next) => {
                if (next !== null)
                  ((value) => {
                    rowChoice.value = value;
                  })(next);
              }}
              items={[
                { value: "current", label: "Anyone" },
                { value: "me", label: "Me" },
              ]}
            >
              <SelectTrigger>
                <SelectValue />
                <SelectIndicator />
              </SelectTrigger>
              <SelectContent>
                <SelectList />
              </SelectContent>
            </Select>
            <NumberInput defaultValue={10} aria-label="Limit">
              <NumberInputDecrement />
              <NumberInputControl />
              <NumberInputIncrement />
            </NumberInput>
            <SegmentedControl
              id="basic-quality-row-view"
              value={view}
              onValueChange={(value) => {
                if (value !== null) {
                  view.value = value;
                }
              }}
            >
              <SegmentedControlLabel>{"View"}</SegmentedControlLabel>
              <SegmentedControlList>
                <SegmentedControlItem value="list">
                  <SegmentedControlItemLabel>{"List"}</SegmentedControlItemLabel>
                </SegmentedControlItem>
                <SegmentedControlItem value="grid">
                  <SegmentedControlItemLabel>{"Grid"}</SegmentedControlItemLabel>
                </SegmentedControlItem>
              </SegmentedControlList>
            </SegmentedControl>
            <Button variant="outline">Reset</Button>
            <Button>Apply</Button>
            <Button variant="quiet" size="icon" aria-label="Refresh">
              <Icon name="refresh-cw" />
            </Button>
          </Inline>
        </Specimen>

        <Specimen label="Actions" align="start">
          <div className="workshop-row">
            <Button data-batch1="button-text">Save changes</Button>
            <Button data-batch1="button-icon-text">
              <Icon name="search" />
              Search
            </Button>
            <Button variant="quiet" size="icon" aria-label="Search" data-batch1="icon-button">
              <Icon name="search" />
            </Button>
          </div>
        </Specimen>

        <Specimen label="Switches and checkboxes" align="start">
          <div className="workshop-row">
            <Checkbox defaultChecked data-batch1="checkbox">
              <CheckboxInput />
              <CheckboxLabel>Keep draft</CheckboxLabel>
            </Checkbox>
            <Switch data-batch1="switch">
              <SwitchInput />
              <SwitchTrack>
                <SwitchThumb />
              </SwitchTrack>
              <SwitchLabel>Notify when complete</SwitchLabel>
            </Switch>
          </div>
        </Specimen>

        <Specimen label="Inline input" align="start">
          <div style={{ width: "100%" }}>
            <PromptInput
              labels={{ input: "Message", submit: "Send" }}
              layout="inline"
              placeholder="Write a message…"

              onSubmit={(event) => event.preventDefault()}
              data-batch1="composer"
            />
          </div>
        </Specimen>
      </div>
    );
  },
});
