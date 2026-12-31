import { expect, test } from "bun:test";
import { createRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { Button, MetaRow } from "meowtail";
import { createMeowtail } from "meowtail/registry";
import { ComposerPanel, PromptInputHint, ComposerPanelMeta } from "meowtail/chat";
import { MetaRowItem, MetaRowLabel, MetaRowProgress } from "meowtail";

function web() {
  const runtime = createRuntime();
  runtime.use(createMeowtail());
  return createWebRenderer(runtime);
}

test("ComposerPanel keeps one PromptInput surface with supporting hint and meta slots", () => {
  const html = web().renderToHtml(
    <ComposerPanel labels={{ input: "Message" }} value="Draft" placeholder="Type a message">
      <PromptInputHint>Use Send to submit</PromptInputHint>
      <ComposerPanelMeta>
        <MetaRow>
          <MetaRowItem>
            <MetaRowLabel>{"45%"}</MetaRowLabel>
          </MetaRowItem>
          <MetaRowProgress value={45} />
        </MetaRow>
      </ComposerPanelMeta>

      <Button>Add</Button>
    </ComposerPanel>,
  );
  expect(html).toContain('data-slot="composer-panel"');
  expect(html).toContain('data-slot="composer-panel-surface"');
  expect(html).toContain('data-slot="composer-panel-meta"');
  expect(html).toContain('data-slot="prompt-input"');
  expect(html).toContain('data-option-prompt-input-surface="default"');
  expect(html.match(/data-slot="prompt-input-surface"/g)).toHaveLength(1);
  expect(html).not.toContain('data-option-prompt-input-surface="none"');
  expect(html.indexOf("Use Send to submit")).toBeLessThan(
    html.indexOf('data-slot="composer-panel-meta"'),
  );
  expect(html).toContain('data-slot="meta-row"');
  expect(html).toContain("Draft");
});

test("ComposerPanel disabled composer remains one composition", () => {
  const html = web().renderToHtml(
    <ComposerPanel value="" placeholder="Type a message" disabled submitDisabled />,
  );
  expect(html).toContain("disabled");
  expect(html).not.toContain('data-slot="composer-panel-meta"');
  expect(html).toContain('data-slot="prompt-input-submit"');
});
