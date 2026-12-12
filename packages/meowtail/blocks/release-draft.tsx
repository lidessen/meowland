import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Button,
  Callout,
  CalloutBody,
  CalloutIcon,
  CalloutTitle,
  Icon,
  Inline,
  Markdown,
  PageFrame,
  PageFrameHeader,
  Prose,
  Stack,
  Text,
  Textarea,
  copyTextToClipboard,
  createTextareaController,
} from "meowtail";
import { uiTokens } from "meowtail/theme";

const initial = `# What's new in Atlas 2.4

Starting Thursday, you can search across your workspace and export a view exactly as you arranged it.

## Find a page from anywhere

Press **⌘ K** on Mac or **Ctrl K** on Windows to search all your projects. Results show the full path, so you can tell two pages with the same name apart.

## Keep columns in order

Drag columns into place in a saved view, then choose **Export CSV**. The file follows the order you see on screen, even after you reopen the view.`;

const suggestion =
  "Changes to shared-view permissions will roll out separately. We’ll share the date once it’s confirmed.";
const note = "\n\n## Shared views\n\n" + suggestion;

/** The file and the review suggestion share a single editable source. */
export function ReleaseDraft() {
  const source = signal(initial);
  const editing = signal(false);
  const editor = createTextareaController();
  const copyState = signal("Copy");
  const hasNote = derived(() => source.value.endsWith(note));
  const change = (value: string) => {
    source.value = value;
    copyState.value = "Copy";
  };
  return (
    <PageFrame
      variant="inset"
      headerPlacement="panel"
      bodyInset="panel"
      scrollOwner="layout"
      aria-label="Release draft"
    >
      <PageFrameHeader>
        <Inline
          align="center"
          justify="between"
          gap="group"
          style={{ paddingBlock: String(uiTokens.space.group) }}
        >
          <Inline align="center" gap="group">
            <Icon name="file-text" size={15} />
            <Text variant="label">atlas-2.4.md</Text>
          </Inline>
          <Inline align="center" gap="group">
            <Button
              size="small"
              variant="quiet"
              disabled={derived(() => !source.value.trim())}
              onClick={async () => {
                const content = source.value;
                try {
                  await copyTextToClipboard(content);
                  if (source.value === content) copyState.value = "Copied";
                } catch {
                  if (source.value === content) copyState.value = "Copy failed";
                }
              }}
            >
              <Icon name="copy" size={14} />
              <span aria-live="polite">{copyState}</span>
            </Button>
            <Button
              size="small"
              variant="outline"
              onClick={() => {
                editing.value = !editing.value;
                if (editing.value) queueMicrotask(() => editor.focus());
              }}
            >
              {derived(() => (editing.value ? "Preview" : "Edit"))}
            </Button>
          </Inline>
        </Inline>
      </PageFrameHeader>
      <Stack gap="panel">
        <Prose measure="fill" hidden={editing}>
          <Markdown text={source} />
        </Prose>
        <div hidden={derived(() => !editing.value)}>
          <Textarea
            aria-label="Draft Markdown"
            controller={editor}
            value={source}
            rows={18}
            onValueChange={change}
          />
        </div>
        <Callout
          tone={derived(() => (hasNote.value ? "tip" : "note"))}
          hidden={derived(
            () => editing.value || (!hasNote.value && /^## Shared views$/im.test(source.value)),
          )}
        >
          <CalloutIcon>
            <Icon name="message-square" size={16} />
          </CalloutIcon>
          <CalloutTitle>
            {derived(() => (hasNote.value ? "Rollout note added" : "Suggested addition"))}
          </CalloutTitle>
          <CalloutBody>
            <Text variant="secondary">
              {derived(() =>
                hasNote.value ? "Shared views now have a separate section." : suggestion,
              )}
            </Text>
            <Inline>
              <Button
                size="small"
                variant="outline"
                onClick={() => {
                  change(hasNote.value ? source.value.slice(0, -note.length) : source.value + note);
                }}
              >
                {derived(() => (hasNote.value ? "Remove note" : "Add rollout note"))}
              </Button>
            </Inline>
          </CalloutBody>
        </Callout>
      </Stack>
    </PageFrame>
  );
}
