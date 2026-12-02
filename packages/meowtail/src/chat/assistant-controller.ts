import { defineController } from "../internal/controller";
import type {
  AssistantChoiceChangeReason,
  AssistantDraft,
  AssistantDraftChangeReason,
} from "./assistant-types";

/** Reads and writes an AssistantView's draft and choices through the same paths as user input. */
export interface AssistantViewController {
  getDraft(): AssistantDraft;
  /** Asks the host to replace the draft. It refuses a disabled or read-only view and an unchanged draft. */
  setDraft(
    draft: AssistantDraft,
    options?: { reason?: AssistantDraftChangeReason; event?: Event },
  ): boolean;
  /** The selected model, or null when the host supplies no models. */
  getModel(): string | null;
  /** Selects one of the enabled models. It refuses an unknown or disabled choice. */
  setModel(
    value: string,
    options?: { reason?: AssistantChoiceChangeReason; event?: Event },
  ): boolean;
  getReasoning(): string | null;
  setReasoning(
    value: string,
    options?: { reason?: AssistantChoiceChangeReason; event?: Event },
  ): boolean;
  /** Moves focus into the message field. */
  focus(): boolean;
  scrollToEnd(): boolean;
}

/** The view's side of a controller. The composer fills in the draft and choice methods on mount. */
export interface AssistantViewBinding {
  getDraft(): AssistantDraft;
  setDraft(
    draft: AssistantDraft,
    options?: { reason?: AssistantDraftChangeReason; event?: Event },
    source?: "agent",
  ): boolean;
  getModel(): string | null;
  setModel(
    value: string,
    options?: { reason?: AssistantChoiceChangeReason; event?: Event },
    source?: "agent",
  ): boolean;
  getReasoning(): string | null;
  setReasoning(
    value: string,
    options?: { reason?: AssistantChoiceChangeReason; event?: Event },
    source?: "agent",
  ): boolean;
  focus(): boolean;
  scrollToEnd(): boolean;
}

const assistantViewController = defineController<AssistantViewController, AssistantViewBinding>(
  "AssistantView",
  {
    getDraft: () => ({ text: "", attachments: [] }),
    setDraft: false,
    getModel: null,
    setModel: false,
    getReasoning: null,
    setReasoning: false,
    focus: false,
    scrollToEnd: false,
  },
);

export function createAssistantViewController(): AssistantViewController {
  return assistantViewController.create();
}

/** Binds a controller to one mounted view; the returned function releases it. */
export function bindAssistantViewController(
  controller: AssistantViewController,
  binding: AssistantViewBinding,
): () => void {
  return assistantViewController.bind(controller, binding);
}
