import { h } from "meowjsx";
import { batch, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Dialog,
  DialogContent,
  DialogTrigger,
  DialogTitle,
  DialogDescription,
  DialogClose,
  Popover,
  PopoverContent,
  PopoverTrigger,
  Stack,
  createDialogController,
} from "meowtail";

export const DialogV2Story = defineStory({
  id: "dialog-v2",
  title: "Dialog · Controlled native surface",
  group: "Overlays and disclosure",
  groupOrder: 50,
  component: "Dialog",
  covers: ["Dialog", "native form", "controlled", "modal"],
  render() {
    const open = signal(false);
    const modal = signal(true);
    const refuse = signal(false);
    const result = signal("No result");
    const controller = createDialogController();
    let native: HTMLDialogElement | undefined;
    let external: HTMLDialogElement | undefined;
    return (
      <Stack align="start">
        <Button>External action</Button>
        <Button
          onClick={() => {
            refuse.value = !refuse.value;
          }}
        >
          Toggle refusal
        </Button>
        <Button
          onClick={() => {
            void controller.open().then((value) => {
              result.value = `${value.reason}:${value.returnValue ?? ""}`;
            });
          }}
        >
          Open from controller
        </Button>
        <output aria-label="Dialog result">{result}</output>
        <Dialog
          id="dialog-pilot"
          open={open}
          modal={modal}
          controller={controller}
          onOpenChange={(next, details) => {
            if (!next && refuse.value) {
              details.cancel();
              return;
            }
            batch(() => {
              open.value = next;
            });
          }}
        >
          <DialogTrigger render={(props) => <Button {...props}>Open native dialog</Button>} />
          <DialogContent
            keepMounted
            ref={(element: HTMLDialogElement) => {
              native = element;
              return () => {
                native = undefined;
              };
            }}
          >
            <Stack gap="group">
              <DialogTitle>Review draft</DialogTitle>
              <DialogDescription>Keep the draft when presentation changes.</DialogDescription>
              <input aria-label="Dialog draft" />
              <Button
                onClick={() => {
                  modal.value = !modal.value;
                }}
              >
                Toggle modal
              </Button>
              <form method="dialog">
                <button value="saved">Save via form</button>
              </form>
              <Button onClick={() => native?.close("native")}>Close natively</Button>
              <DialogClose>Close dialog</DialogClose>
            </Stack>
          </DialogContent>
        </Dialog>
        <Popover id="lower-popover">
          <PopoverTrigger>Open lower popup</PopoverTrigger>
          <PopoverContent keepMounted aria-label="Lower popup">
            <Button onClick={() => external?.showModal()}>Open unmanaged dialog</Button>
          </PopoverContent>
        </Popover>
        <dialog
          aria-label="Unmanaged native dialog"
          ref={(node: HTMLDialogElement) => {
            external = node;
          }}
        >
          <button onClick={() => external?.close()}>Close unmanaged dialog</button>
        </dialog>
      </Stack>
    );
  },
});
