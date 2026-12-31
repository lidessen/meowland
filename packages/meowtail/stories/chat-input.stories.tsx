import { h, type Child } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  ActionRow,
  Button,
  Dialog,
  DialogContent,
  DialogClose,
  DialogHeader,
  DialogTitle,
  DialogHeaderTitle,
  DialogHeaderDescription,
  DialogHeaderIdentity,
  DialogPanel,
  Inline,
  Stack,
  PageFrameHeader,
} from "meowtail";
import { Attachments, PromptInput, PromptInputHint, PromptInputAttachments } from "meowtail/chat";
import { Icon } from "meowtail/icons";
import { Measure, Note } from "./specimen";

const imageUrl =
  "data:image/svg+xml," +
  encodeURIComponent(
    '<svg xmlns="http://www.w3.org/2000/svg" width="360" height="240" viewBox="0 0 360 240"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#eef2ff"/><stop offset="1" stop-color="#fdf2f8"/></linearGradient></defs><rect width="360" height="240" fill="url(#bg)"/><rect x="26" y="26" width="308" height="226" rx="12" fill="#ffffff" stroke="#e4e4e7"/><circle cx="40" cy="40" r="3.5" fill="#fca5a5"/><circle cx="52" cy="40" r="3.5" fill="#fcd34d"/><circle cx="64" cy="40" r="3.5" fill="#86efac"/><rect x="42" y="62" width="68" height="8" rx="4" fill="#e4e4e7"/><rect x="42" y="78" width="51" height="8" rx="4" fill="#f4f4f5"/><rect x="42" y="94" width="58" height="8" rx="4" fill="#f4f4f5"/><rect x="126" y="58" width="192" height="81" rx="8" fill="#6366f1" fill-opacity="0.14"/><rect x="126" y="151" width="154" height="8" rx="4" fill="#e4e4e7"/><rect x="126" y="167" width="106" height="8" rx="4" fill="#f4f4f5"/></svg>',
  );
const sampleFiles = [
  { id: "layout", name: "workspace-sketch.svg", mediaType: "image/svg+xml", url: imageUrl },
  {
    id: "notes",
    name: "interaction-review-and-acceptance-notes.md",
    mediaType: "text/markdown",
    url: "data:text/plain;charset=utf-8,%23%20Review",
    sizeBytes: 2480,
  },
];

export const InlineComposer = defineStory({
  id: "composer-inline",
  title: "Prompt Input · Inline layout for short drafts",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "PromptInput",
  variant: "Inline editing",
  description:
    "A short draft shares one row with its actions and grows into more lines as you write. The keyboard hint appears under the field while it has focus.",
  render: () => (
    <Measure width="content">
      <PromptInput layout="inline" onSubmit={(event) => event.preventDefault()}>
        <PromptInputHint id="inline-composer-hint">
          Enter for a new line · Use Send to submit
        </PromptInputHint>

        <Button variant="quiet" size="small" aria-label="Add attachment">
          <Icon name="plus" />
        </Button>
      </PromptInput>
    </Measure>
  ),
});

export const ComposerAttachments = defineStory({
  id: "composer-attachments",
  title: "Prompt Input · Attachments in the draft",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "PromptInput",
  variant: "Attachments and draft",
  description:
    "Images show as thumbnails and files keep their names. Removing one only changes the next send, and the draft stays while a send is pending or after it fails.",
  render() {
    const draft = signal("Use this sketch to check the reading order on a narrow screen.");
    const pending = signal(false);
    const feedback = signal(
      "Local simulation. Attachments are not uploaded and messages are not sent to a service. ",
    );
    const submitted = signal("Not submitted yet.");
    const attachments = signal<Child>(null);
    let files = [...sampleFiles];
    const previewOpen = signal(false);
    const previewName = signal("");
    const previewContent = signal<Child>(null);
    const show = (file: (typeof sampleFiles)[number]) => {
      previewName.value = file.name;
      previewContent.value = file.mediaType.startsWith("image/") ? (
        <img src={file.url} alt={file.name} style={{ maxWidth: "100%", maxHeight: "50vh" }} />
      ) : (
        <p>
          Check the narrow-screen reading order, long file names, and continued editing. Shows a
          built-in review record; no local file is read.
        </p>
      );
      previewOpen.value = true;
    };
    const refresh = () => {
      attachments.value = files.length ? (
        <Attachments
          aria-label="Pending attachments"
          items={files.map((file) => ({
            ...file,
            onPreview: () => show(file),
            onRemove: () => {
              files = files.filter((entry) => entry.id !== file.id);
              refresh();
              feedback.value = `Removed ${file.name}. The draft is unchanged.`;
            },
          }))}
        />
      ) : null;
    };
    refresh();
    return (
      <Measure width="content">
        <Stack gap="panel">
          <Stack gap="group">
            <strong>Check the reading order in the workspace</strong>
            <span>Confirm the attached materials first, then write down what to move forward.</span>
          </Stack>
          <PromptInput
            labels={{ input: "Working draft" }}
            value={draft}
            submitDisabled={pending}

            onValueChange={(next) => {
              draft.value = next;
            }}
            onSubmit={(event) => {
              event.preventDefault();
              if (pending.value) return;
              submitted.value = `This submission: ${draft.value} · ${files.length} attachment${files.length === 1 ? "" : "s"}`;
              pending.value = true;
              feedback.value =
                "Simulating locally; you can keep editing the next draft while waiting.";
            }}
          >
            <PromptInputAttachments>{attachments}</PromptInputAttachments>
            <PromptInputHint id="input-attachment-hint">
              You can keep editing while waiting for a result; removing an attachment only affects
              the next submission.
            </PromptInputHint>

            <Button
              variant="quiet"
              size="small"
              onClick={() => {
                files = [...sampleFiles];
                refresh();
                feedback.value = "Restored the two built-in sample attachments.";
              }}
            >
              <Icon name="paperclip" />
              Restore sample attachments
            </Button>
          </PromptInput>
          <Stack gap="group">
            <p data-submitted-snapshot>{submitted}</p>
            <ActionRow>
              <Button
                variant="outline"
                size="small"
                onClick={() => {
                  if (!pending.value) return;
                  pending.value = false;
                  feedback.value =
                    "Simulated send failure. The latest draft and current attachments were kept; you can send again.";
                }}
              >
                Simulate failure
              </Button>
              <Button
                variant="quiet"
                size="small"
                onClick={() => {
                  if (!pending.value) return;
                  pending.value = false;
                  feedback.value =
                    "Simulated send success. The latest draft and current attachments are still kept.";
                }}
              >
                Simulate success
              </Button>
            </ActionRow>
            <Note role="status">{feedback}</Note>
          </Stack>
          <Dialog
            open={previewOpen}
            onOpenChange={(next) => {
              previewOpen.value = next;
            }}
          >
            <DialogContent keepMounted>
              <DialogPanel>
                <PageFrameHeader>
                  <DialogHeader>
                    <DialogHeaderIdentity>
                      <DialogTitle
                        id="input-preview-title"
                        render={(part) => <DialogHeaderTitle {...part} />}
                      >
                        {previewName}
                      </DialogTitle>
                      <DialogHeaderDescription>
                        {"Built-in material preview"}
                      </DialogHeaderDescription>
                    </DialogHeaderIdentity>
                  </DialogHeader>
                </PageFrameHeader>

                <Stack gap="section">
                  {previewContent}
                  <Inline justify="end">
                    <DialogClose
                      render={(props) => (
                        <Button {...props} variant="outline">
                          Back to draft
                        </Button>
                      )}
                    />
                  </Inline>
                </Stack>
              </DialogPanel>
            </DialogContent>
          </Dialog>
        </Stack>
      </Measure>
    );
  },
});

export const SentAttachments = defineStory({
  id: "attachments-sent",
  title: "Attachments · Sent images and files",
  group: "Agent and conversation",
  groupOrder: 90,
  component: "Attachments",
  variant: "Sent materials",
  description:
    "Images and files in a sent message: open an image to see it whole, or download a file. Nothing can be removed once it is sent.",
  render: () => (
    <Measure width="content">
      <Stack gap="group">
        <strong>Workspace reading order</strong>
        <p>
          The attachments are the basis for this discussion. Open the image to see its original
          proportions, and download the record to revisit the checked items.
        </p>
        <Attachments aria-label="Sent materials" items={sampleFiles} />
      </Stack>
    </Measure>
  ),
});
