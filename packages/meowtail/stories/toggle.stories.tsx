import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { Badge, Button, Inline, Toggle, Stack } from "meowtail";

export const ToggleStory = defineStory({
  id: "pill-tags",
  title: "Toggle · Filters and status tags",
  group: "Feedback and labels",
  groupOrder: 80,
  component: "Toggle",
  description: "24px pill buttons and 20px read-only tags; the caller owns the selection state.",
  render() {
    const pressed = signal(true);
    return (
      <Stack>
        <Inline align="center">
          <Toggle
            pressed={pressed}
            onPressedChange={(value: boolean) => {
              pressed.value = value;
            }}
          >
            Show running only
          </Toggle>
          <Toggle>Exit code 1</Toggle>
          <Toggle defaultPressed={false} disabled>
            Unavailable filter
          </Toggle>
          <Button size="small">Refresh</Button>
        </Inline>
        <Inline>
          {(["neutral", "success", "accent", "warning", "danger"] as const).map((tone, index) => (
            <Badge size="small" tone={tone}>
              {index + 1}
            </Badge>
          ))}
        </Inline>
      </Stack>
    );
  },
});
