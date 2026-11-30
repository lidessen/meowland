import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Button,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogClose,
  DialogPanel,
  Stack,
} from "meowtail";

export const DialogContentInsetsStory = defineStory({
  id: "dialog-content-insets",
  title: "Dialog content insets",
  render: () => (
    <Stack align="start">
      {(["headerless-short", "headerless-long", "custom-header"] as const).map((kind) => {
        return (
          <Dialog>
            <DialogTrigger render={(props) => <Button {...props}>Open {kind}</Button>} />
            <DialogContent keepMounted aria-label={kind}>
              <DialogPanel
                header={kind === "custom-header" ? <strong>Custom header</strong> : undefined}
              >
                <Stack gap="section">
                  <Button>First action</Button>
                  {kind !== "headerless-short"
                    ? Array.from({ length: 20 }, (_, index) => (
                        <p>Content {index + 1}: Keep the reading area independently scrollable.</p>
                      ))
                    : null}
                  <DialogClose render={(props) => <Button {...props}>Last action</Button>} />
                </Stack>
              </DialogPanel>
            </DialogContent>
          </Dialog>
        );
      })}
    </Stack>
  ),
});
