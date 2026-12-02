import { h, type Context } from "meowjsx";
import { createPartScope, takeParts, type PartProps } from "../internal/part-scope";
import {
  PromptInput,
  createChatComposerController,
  type PromptInputController,
  type PromptInputProps,
} from "./prompt-input";

/** Reads and writes the draft; the panel's writing surface is a PromptInput. */
export type ComposerPanelController = PromptInputController;
export function createComposerPanelController(): ComposerPanelController {
  return createChatComposerController();
}

export interface ComposerPanelProps extends PromptInputProps {
  meta?: never;
}

const panel = createPartScope<Context<typeof ComposerPanel>["parts"]>("ComposerPanel");

/**
 * A PromptInput and optional page-level meta row. The composer keeps its single
 * writing surface and external hint; this panel owns the surrounding composition. Its children are
 * the composer's, plus an optional `ComposerPanelMeta` that the panel lifts out below the writing
 * surface.
 * @keyboardFrom PromptInput
 */
export function ComposerPanel(
  { children, className, ref, ...props }: ComposerPanelProps,
  context: Context<typeof ComposerPanel>,
) {
  const parts = context.parts;
  const {
    parts: [meta],
    rest,
  } = takeParts(children, ComposerPanelMeta);
  return (
    <div className={className} data-pattern="composer-panel" ref={[parts.root, ref]}>
      <div ref={parts.surface}>
        <PromptInput {...props}>{rest}</PromptInput>
      </div>
      <panel.Lift parts={parts}>{meta}</panel.Lift>
    </div>
  );
}

ComposerPanel.meta = {
  name: "composer-panel",
  parts: ["root", "surface", "meta"],
} as const;

/** Page-level facts below the writing surface, usually a MetaRow. */
export function ComposerPanelMeta(props: PartProps) {
  return panel.lifted("meta", "div", props);
}
