import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Button,
  Card,
  CardHeader,
  CardTitle,
  CardDescription,
  CardContent,
  CardFooter,
  ChatQuestion,
  ChatQuestionActions,
  ChatQuestionContent,
  ChatQuestionEyebrow,
  ChatQuestionTitle,
  RadioGroup,
  RadioGroupLabel,
  RadioGroupItem,
  RadioGroupItemLabel,
  RadioGroupItemDescription,
  Select,
  SelectContent,
  SelectIndicator,
  SelectList,
  SelectTrigger,
  SelectValue,
  Field,
  FieldControl,
  FieldLabel,
  Inline,
  Input,
  NativeSelect,
  NativeSelectOption,
  Stack,
} from "meowtail";
import { Measure } from "../specimen";

export const ScaleStory = defineStory({
  id: "scale-reference",
  title: "Default Scale · Controls and composition",
  group: "Composition examples",
  groupOrder: 110,
  description:
    "Check the proportions of text, controls, options, and containers on one screen. Default styles come straight from the component theme; nothing is enlarged or shrunk just for the demo.",
  covers: [
    "body and controls",
    "group/section/panel spacing",
    "nested composition",
    "long option",
    "narrow layout",
  ],
  render: () => (
    <Measure width="content">
      <Stack gap="panel">
        <Stack gap="group">
          <strong>Start with the basic controls, then check the composed scale</strong>
          <span>
            Related content stays close while separate regions get space. Text wraps when long and
            buttons stay recognizable.
          </span>
          <Inline gap="group">
            <Input aria-label="Project name" placeholder="Project name" />
            <Button>Save</Button>
            <Button variant="quiet">Cancel</Button>
          </Inline>
          <Inline gap="group">
            <NativeSelect aria-label="Native select" value="current">
              <NativeSelectOption value="current">Current workspace</NativeSelectOption>
              <NativeSelectOption value="new">New workspace</NativeSelectOption>
            </NativeSelect>
            <Select
              id="scale-select"
              aria-label="Custom select"
              defaultValue="current"
              items={[
                { value: "current", label: "Current workspace" },
                { value: "new", label: "New workspace" },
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
          </Inline>
        </Stack>
        <Card>
          <CardHeader>
            <CardTitle>Workspace settings</CardTitle>
            <CardDescription>
              Inside a separate container, fields and actions keep the same control scale.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Field>
              <FieldLabel>Display name</FieldLabel>
              <FieldControl>
                <Input id="scale-name" defaultValue="My workspace" />
              </FieldControl>
            </Field>
          </CardContent>
          <CardFooter>
            <Button>Save settings</Button>
            <Button variant="quiet">Restore defaults</Button>
          </CardFooter>
        </Card>
        <ChatQuestion questionId="scale-question">
          <ChatQuestionEyebrow />
          <ChatQuestionTitle>How should this question be handled next?</ChatQuestionTitle>
          <ChatQuestionContent>
            <RadioGroup id="scale-choice">
              <RadioGroupLabel data-hidden="true">How to proceed</RadioGroupLabel>
              {[
                { value: "continue", label: "Keep investigating and preserve the existing work" },
                {
                  value: "review",
                  label:
                    "Review the existing results first, then decide whether to continue with the unfinished parts",
                },
              ].map((option) => (
                <RadioGroupItem
                  value={option.value}
                  disabled={"disabled" in option && option.disabled === true}
                >
                  <RadioGroupItemLabel>{option.label}</RadioGroupItemLabel>
                  {"description" in option && typeof option.description === "string" ? (
                    <RadioGroupItemDescription>{option.description}</RadioGroupItemDescription>
                  ) : null}
                </RadioGroupItem>
              ))}
            </RadioGroup>
          </ChatQuestionContent>
          <ChatQuestionActions>
            {[
              <Button>Submit answer</Button>,
              <Button variant="quiet">Answer in text</Button>,
              <Button variant="quiet">Cancel question</Button>,
            ]}
          </ChatQuestionActions>
        </ChatQuestion>
      </Stack>
    </Measure>
  ),
});
