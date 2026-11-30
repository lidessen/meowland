import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Button, Stack, createOverlayHost, OverlayHost, type ToastHandle } from "meowtail";

export const ToastStory = defineStory({
  id: "toast-feedback",
  title: "Toast · Host-controlled visibility",
  group: "Feedback and labels",
  groupOrder: 80,
  component: "Toast",
  description: "The host shows and dismisses a persistent toast.",
  render() {
    const host = createOverlayHost();
    let toast: ToastHandle | undefined;
    return (
      <Stack align="start">
        <Button
          onClick={() => {
            toast = host.toast({
              title: "Saved the local sample.",
              action: { label: "Undo", onAction: () => {} },
            });
          }}
        >
          Show toast
        </Button>
        <Button variant="quiet" onClick={() => toast?.close()}>
          Dismiss toast
        </Button>
        <OverlayHost host={host} />
      </Stack>
    );
  },
});
