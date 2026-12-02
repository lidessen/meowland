import { createContext } from "meowjsx";
import type { MessageRole } from "./message";

export const messageRoleContext = createContext<MessageRole>("assistant");
