import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Field,
  FieldControl,
  FieldLabel,
  Input,
  Dialog,
  DialogContent,
  DialogClose,
  DialogPanel,
  DialogHeader,
  DialogTitle,
  DialogHeaderTitle,
  DialogDescription,
  DialogHeaderDescription,
  DialogHeaderIdentity,
  DialogHeaderActions,
  DialogActions,
  Stack,
  PageFrameHeader,
} from "meowtail";

export const ModalStory = defineStory({
  id: "modal",
  title: "Dialog · Title, body, actions, and focus return",
  group: "Overlays and disclosure",
  groupOrder: 50,
  component: "Dialog",
  variant: "Controlled open state",
  description:
    "The host owns the open signal: the trigger opens a native modal, Escape, the backdrop and the header close entry ask the host to close it, and focus returns to the trigger.",
  covers: ["title", "description", "actions", "Escape", "backdrop", "focus return"],
  render() {
    const open = signal(false);
    return (
      <Stack align="start">
        <Button
          onClick={() => {
            open.value = true;
          }}
        >
          Rename workspace
        </Button>
        <p>The dialog edits one name and keeps its draft until the review is done.</p>
        <Dialog
          open={open}
          onOpenChange={(next) => {
            open.value = next;
          }}
        >
          <DialogContent keepMounted>
            <DialogPanel>
              <PageFrameHeader>
                <DialogHeader>
                  <DialogHeaderIdentity>
                    <DialogTitle
                      id="modal-title-1"
                      render={(part) => <DialogHeaderTitle {...part} />}
                    >
                      {"Rename workspace"}
                    </DialogTitle>
                    <DialogDescription
                      id="modal-description-1"
                      render={(part) => <DialogHeaderDescription {...part} />}
                    >
                      {"The name appears in the sidebar, shared links and browser titles."}
                    </DialogDescription>
                  </DialogHeaderIdentity>
                  <DialogHeaderActions>
                    {<DialogClose aria-label="Close">×</DialogClose>}
                  </DialogHeaderActions>
                </DialogHeader>
              </PageFrameHeader>

              <Field>
                <FieldLabel>Workspace name</FieldLabel>
                <FieldControl>
                  <Input id="modal-workspace-name" defaultValue="Meowland workspace" />
                </FieldControl>
              </Field>
              <DialogActions>
                {[
                  <Button
                    variant="quiet"
                    onClick={() => {
                      open.value = false;
                    }}
                  >
                    Cancel
                  </Button>,
                  <Button
                    onClick={() => {
                      open.value = false;
                    }}
                  >
                    Save name
                  </Button>,
                ]}
              </DialogActions>
            </DialogPanel>
          </DialogContent>
        </Dialog>
      </Stack>
    );
  },
});

export const ModalLongBodyStory = defineStory({
  id: "modal-long-body",
  title: "Dialog · Long body scrolling",
  group: "Overlays and disclosure",
  groupOrder: 50,
  component: "Dialog",
  variant: "Fixed header and scrolling body",
  description:
    "The title and close entry stay in the panel header while a long generated review scrolls in the body; the action row sits after the content.",
  covers: ["long body", "body scroll", "header stays", "action row"],
  render() {
    const open = signal(false);
    return (
      <Stack align="start">
        <Button
          onClick={() => {
            open.value = true;
          }}
        >
          Review long summary
        </Button>
        <Dialog
          open={open}
          onOpenChange={(next) => {
            open.value = next;
          }}
        >
          <DialogContent keepMounted>
            <DialogPanel>
              <PageFrameHeader>
                <DialogHeader>
                  <DialogHeaderIdentity>
                    <DialogTitle
                      id="modal-title-2"
                      render={(part) => <DialogHeaderTitle {...part} />}
                    >
                      {"Review generated summary"}
                    </DialogTitle>
                    <DialogDescription
                      id="modal-description-2"
                      render={(part) => <DialogHeaderDescription {...part} />}
                    >
                      {"The source order and the operator comments stay together in the review."}
                    </DialogDescription>
                  </DialogHeaderIdentity>
                  <DialogHeaderActions>
                    {<DialogClose aria-label="Close">×</DialogClose>}
                  </DialogHeaderActions>
                </DialogHeader>
              </PageFrameHeader>

              <Stack gap="group">
                {Array.from({ length: 24 }, (_, index) => (
                  <p>
                    Item {index + 1}: The generated summary keeps the source order, notes which
                    files changed, and leaves the operator's comments beside the matching paragraph.
                  </p>
                ))}
              </Stack>
              <DialogActions>
                {[
                  <Button
                    variant="quiet"
                    onClick={() => {
                      open.value = false;
                    }}
                  >
                    Close review
                  </Button>,
                  <Button
                    onClick={() => {
                      open.value = false;
                    }}
                  >
                    Accept summary
                  </Button>,
                ]}
              </DialogActions>
            </DialogPanel>
          </DialogContent>
        </Dialog>
      </Stack>
    );
  },
});

export const ModalNonDismissibleStory = defineStory({
  id: "modal-non-dismissible",
  title: "Dialog · Explicit close only",
  group: "Overlays and disclosure",
  groupOrder: 50,
  component: "Dialog",
  variant: "Non-dismissible review",
  description:
    "dismissible={false} removes the header close entry and ignores Escape and backdrop clicks, so only the host action can finish the review.",
  covers: ["dismissible false", "no header close", "Escape ignored", "backdrop ignored"],
  render() {
    const open = signal(false);
    return (
      <Stack align="start">
        <Button
          onClick={() => {
            open.value = true;
          }}
        >
          Start final review
        </Button>
        <Dialog
          open={open}
          onOpenChange={(next) => {
            open.value = next;
          }}
          dismissible={false}
        >
          <DialogContent keepMounted>
            <DialogPanel>
              <PageFrameHeader>
                <DialogHeader>
                  <DialogHeaderIdentity>
                    <DialogTitle
                      id="modal-title-3"
                      render={(part) => <DialogHeaderTitle {...part} />}
                    >
                      {"Final review in progress"}
                    </DialogTitle>
                    <DialogDescription
                      id="modal-description-3"
                      render={(part) => <DialogHeaderDescription {...part} />}
                    >
                      {"Escape and the backdrop are disabled until the review completes."}
                    </DialogDescription>
                  </DialogHeaderIdentity>
                </DialogHeader>
              </PageFrameHeader>

              <p>
                Finishing the review records the current summary. The dialog closes only from the
                explicit action so an accidental Escape does not lose the review.
              </p>
              <DialogActions>
                {
                  <Button
                    onClick={() => {
                      open.value = false;
                    }}
                  >
                    Mark review complete
                  </Button>
                }
              </DialogActions>
            </DialogPanel>
          </DialogContent>
        </Dialog>
      </Stack>
    );
  },
});
