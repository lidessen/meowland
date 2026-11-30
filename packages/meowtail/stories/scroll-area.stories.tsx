import { h } from "meowjsx/runtime";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaScrollbar,
  ScrollAreaScrollToEnd,
  ScrollAreaThumb,
  ScrollAreaViewport,
  createScrollAreaController,
} from "meowtail";

function ScrollAreaDemo() {
  const entries = signal(
    Array.from({ length: 15 }, (_, index) => `Event ${index + 1}: the workspace is ready.`).join(
      "\n",
    ),
  );
  let count = 15;
  const controller = createScrollAreaController();
  return (
    <div className="workshop-composition">
      <header className="workshop-composition-header">
        <h2>Activity log</h2>
        <p>Read earlier events without losing your place as new ones arrive.</p>
      </header>
      <div style="display:flex;gap:8px;flex-wrap:wrap">
        <Button
          onClick={() => {
            count += 1;
            entries.value += `\nEvent ${count}: the workspace is ready.`;
          }}
        >
          Add event
        </Button>
        <Button onClick={() => controller.scrollToStart()}>Read from start</Button>
      </div>
      <ScrollArea
        controller={controller}
        stickToEnd
        style="height:260px;margin-top:16px;border:1px solid currentColor;border-radius:8px"
      >
        <ScrollAreaViewport aria-label="Activity log" role="region">
          <ScrollAreaContent style="padding:16px;white-space:pre-wrap;line-height:2">
            {entries}
          </ScrollAreaContent>
        </ScrollAreaViewport>
        <ScrollAreaScrollbar>
          <ScrollAreaThumb />
        </ScrollAreaScrollbar>
        <ScrollAreaScrollToEnd
          render={(bindings) => <Button {...bindings} />}
          style="position:absolute;right:20px;bottom:12px"
        >
          Latest
        </ScrollAreaScrollToEnd>
      </ScrollArea>
    </div>
  );
}

export const ScrollAreaStory = defineStory({
  id: "scroll-area",
  title: "Scroll Area · Activity log",
  group: "Pages and layout",
  groupOrder: 10,
  component: "ScrollArea",
  variant: "Following new events",
  description: "A bounded native viewport follows incoming events until the reader scrolls away.",
  covers: ["ScrollArea stickToEnd", "scrollbar drag", "keyboard scrolling", "controller"],
  render: () => <ScrollAreaDemo />,
});
