import { parts } from "meowcss/meowjsx";
import { badgeRules } from "../shared/state-badge.styles";
import type { Message } from "../../chat/message";
import type { ChatStatus } from "../../chat/status";
import type { Task } from "../../chat/task";
import type { Tool } from "../../chat/tool";
const messagePartRefs = parts<typeof Message>("message");
const chatStatusPartRefs = parts<typeof ChatStatus>("chat-status");
const taskPartRefs = parts<typeof Task>("task");
const toolPartRefs = parts<typeof Tool>("tool");

/** The chat badges: a tool row, a task header, a message's state and ChatStatus presence. */
export const chatStateBadgeStyles = /* @__PURE__ */ badgeRules(
  [toolPartRefs.status, taskPartRefs.status, chatStatusPartRefs.root, messagePartRefs.status],
  [toolPartRefs.status, taskPartRefs.status, messagePartRefs.status],
  chatStatusPartRefs.root,
);
