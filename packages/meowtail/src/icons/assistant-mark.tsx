import { h, type Child, type ClassValue } from "meowjsx";
import { MeowlandMark } from "./meowland-mark";

export interface AssistantMarkProps {
  className?: ClassValue;
}

/**
 * The assistant's identity mark, reusing the unified Meowland mark artwork so light and dark
 * schemes match the brand assets.
 */
export function AssistantMark({ className }: AssistantMarkProps = {}): Child {
  return <MeowlandMark className={["meow-assistant-mark", className]} />;
}
