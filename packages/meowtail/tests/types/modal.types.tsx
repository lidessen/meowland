import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import {
  Button,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogClose,
  createDialogController,
} from "../../src/index";

const open = signal(false);
const modal = signal<boolean | "trap-focus">(true);
const controller = createDialogController();
const dialog = (
  <Dialog
    open={open}
    modal={modal}
    controller={controller}
    onOpenChange={(next, details) => {
      if (details.reason === "escape-key") details.cancel();
      else open.value = next;
    }}
  >
    <DialogTrigger render={(props) => <Button {...props}>Open</Button>} />
    <DialogContent keepMounted>
      <DialogTitle>Review</DialogTitle>
      <DialogClose>Cancel</DialogClose>
    </DialogContent>
  </Dialog>
);
void dialog;
// @ts-expect-error visibility is boolean or a boolean Signal.
const invalidOpen = <Dialog open="yes" />;
// @ts-expect-error native dialog semantics do not accept a role override.
const invalidRole = <Dialog role="alertdialog" />;
// @ts-expect-error labels are wired by parts or the standard aria attributes on content.
const invalidLegacy = <Dialog labelledBy="old-title" />;
void invalidOpen;
void invalidRole;
void invalidLegacy;
