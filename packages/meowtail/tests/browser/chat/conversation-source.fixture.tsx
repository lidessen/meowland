import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { createMeowtail } from "../../../src/registry/factory";
import { ChatConversation } from "../../../src/chat/conversation";

const root = document.getElementById("host")!;
const renderer = createWebRenderer(createRuntime({ plugins: [createMeowtail()] }));
renderer.render(
  <ChatConversation style="height:200px">
    <div id="messages" style="height:800px">
      Transcript
    </div>
  </ChatConversation>,
  root,
);
