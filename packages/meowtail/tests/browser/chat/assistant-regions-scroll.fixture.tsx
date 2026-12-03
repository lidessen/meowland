import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { themeAttributes } from "meowcss";
import { createMeowtail } from "../../../src/registry/factory";
import { standardOptions, defineMeowtailTheme, chatStyles } from "../../../src/theme";
import { AssistantView } from "../../../src/chat/assistant";
import type { AssistantMessage } from "../../../src/chat/assistant-types";

const theme = defineMeowtailTheme({ families: [chatStyles] });
const host = document.getElementById("host")!;
for (const [name, value] of Object.entries(
  themeAttributes(theme, standardOptions.select({ scheme: "light" })),
))
  host.setAttribute(name, value);
const sheet = document.createElement("style");
sheet.textContent = theme.cssText;
document.head.append(sheet);
const messages: AssistantMessage[] = Array.from({ length: 35 }, (_, index) => ({
  id: `message-${index}`,
  role: "user",
  author: "You",
  parts: [{ id: "text", kind: "text", text: `Reading item ${index + 1}` }],
}));
const activity = {
  title: "Current work",
  statusText: "Running",
  description: Array.from({ length: 450 }, () => "Long activity details.").join(" "),
};
const work = [
  {
    id: "task",
    title: "Review task",
    statusText: "Ready",
    detail: Array.from({ length: 70 }, (_, index) => `Detail paragraph ${index + 1}.`).join("\n\n"),
  },
];
const renderer = createWebRenderer(createRuntime({ plugins: [createMeowtail()] }));
const mounted = renderer.render(
  <AssistantView
    messages={messages}
    activity={activity}
    work={work}
    style="width:600px;height:440px"
  />,
  host,
);
Object.assign(window, { disposeAssistant: () => mounted.unmount() });
