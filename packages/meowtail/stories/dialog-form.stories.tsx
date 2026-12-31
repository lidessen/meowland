import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Button,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogClose,
  DialogPanel,
  DialogHeader,
  DialogHeaderEyebrow,
  DialogTitle,
  DialogHeaderTitle,
  DialogDescription,
  DialogHeaderDescription,
  DialogHeaderIdentity,
  DialogHeaderActions,
  DialogFooter,
  Field,
  FieldControl,
  FieldLabel,
  Input,
  PageFrameHeader,
} from "meowtail";
import { Icon } from "meowtail/icons";
import { Note } from "./specimen";

export const DialogFormStory = defineStory({
  id: "dialog-form",
  title: "Dialog · Editing and long content",
  group: "Overlays and disclosure",
  groupOrder: 50,
  component: "Dialog",
  variant: "Editing and long content",
  description:
    "Submits and returns through native form method=dialog. Long content stays readable in the dialog, and the title, description, close, and save each have their role.",
  covers: [
    "DialogPanel form",
    "DialogHeader eyebrow/actions/long title",
    "DialogFooter",
    "native validation",
    "Escape/focus return",
    "long content",
  ],
  render: () => (
    <div className="workshop-stack workshop-constrained">
      <Dialog>
        <DialogTrigger
          render={(props) => (
            <Button {...props} data-edit-open>
              Edit delivery notes
            </Button>
          )}
        />
        <Note role="status" data-edit-feedback>
          The local sample has not been modified yet.
        </Note>
        <DialogContent keepMounted>
          <DialogPanel render={(part) => <form {...part} />} method="dialog">
            <PageFrameHeader>
              <DialogHeader>
                <DialogHeaderIdentity>
                  <DialogHeaderEyebrow>{"Pre-delivery check"}</DialogHeaderEyebrow>
                  <DialogTitle id="edit-title" render={(part) => <DialogHeaderTitle {...part} />}>
                    {
                      "Write a verifiable description for this component design and interaction improvement"
                    }
                  </DialogTitle>
                  <DialogDescription
                    id="edit-description"
                    render={(part) => <DialogHeaderDescription {...part} />}
                  >
                    {"Built-in sample; saving only closes the dialog and shows a local receipt."}
                  </DialogDescription>
                </DialogHeaderIdentity>
                <DialogHeaderActions>
                  {
                    <DialogClose
                      value="cancel"
                      render={(props) => (
                        <Button variant="quiet" size="icon" {...props} aria-label="Close editing">
                          <Icon name="x" />
                        </Button>
                      )}
                    />
                  }
                </DialogHeaderActions>
              </DialogHeader>
            </PageFrameHeader>

            <Field>
              <FieldLabel>Description title</FieldLabel>
              <FieldControl>
                <Input
                  id="edit-name"
                  name="title"
                  defaultValue="Calibrate component proportions and theme boundaries"
                  required
                  autofocus
                />
              </FieldControl>
            </Field>
            <section className="workshop-document" aria-label="Sample delivery notes">
              {[
                "Delivery content: This sample includes buttons, inputs, and a confirmation dialog, with two themes and light and dark appearances for each.",
                "Review scope: Check long titles, form hints, and action positions on desktop and narrow screens, and record any issues found while using the keyboard.",
                "Current limitations: No project service is connected here; saving only updates the receipt on this page, and this note is not kept after the page is refreshed.",
                "Follow-up work: Adopt the confirmed components in real pages, then verify loading, failure, and recovery. Unfinished checks should stay in the delivery record.",
              ].map((copy) => (
                <p>{copy}</p>
              ))}
            </section>
            <DialogFooter>
              <DialogClose
                value="cancel"
                render={(props) => (
                  <Button {...props} variant="quiet">
                    Cancel
                  </Button>
                )}
              />
              <Button type="submit" value="save">
                Save description
              </Button>
            </DialogFooter>
          </DialogPanel>
        </DialogContent>
      </Dialog>
    </div>
  ),
  setup({ root, onCleanup, report }) {
    const dialog = root.querySelector<HTMLDialogElement>("dialog")!;
    const trigger = root.querySelector<HTMLButtonElement>("[data-edit-open]")!;
    const closed = () => {
      const message =
        dialog.returnValue === "save"
          ? "Saved the local description."
          : "Editing canceled; returned to the previous place.";
      root.querySelector("[data-edit-feedback]")!.textContent = message;
      trigger.focus();
      report(message);
    };
    dialog.addEventListener("close", closed);
    onCleanup(() => {
      dialog.removeEventListener("close", closed);
    });
  },
});
