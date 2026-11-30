import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "../../../src/registry/factory";
import { AssistantView } from "../../../src/chat/assistant";
import type { AssistantMessage } from "../../../src/chat/assistant-types";

const message = (id: string): AssistantMessage => ({
  id,
  role: "assistant",
  author: "Assistant",
  parts: [
    { id: `part-${id}`, kind: "text", text: `Message ${id}: a line of content for reading.` },
  ],
});
const messages = signal<readonly AssistantMessage[]>(
  Array.from({ length: 25 }, (_, index) => message(String(index))),
);
const renderer = createWebRenderer(createRuntime({ plugins: [createMeowtail()] }));
renderer.render(
  <AssistantView
    messages={messages}
    history={false}
    onLoadOlder={() => {
      messages.value = [message("older"), ...messages.value];
    }}
  />,
  document.getElementById("host")!,
);
Object.assign(window, {
  appendMessage: () => {
    messages.value = [...messages.value, message(`new-${messages.value.length}`)];
  },
});
