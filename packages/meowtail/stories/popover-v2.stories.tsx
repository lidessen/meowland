import { defaultRuntime, h } from "meowjsx";
import { createWebRenderer } from "meowjsx/web";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Input,
  Stack,
  Popover,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverTitle,
  PopoverTrigger,
  createPopoverController,
} from "meowtail";

export const PopoverContainerStory = defineStory({
  id: "popover-container",
  title: "Popover · Container presentation and controlled actions",
  group: "Overlays and disclosure",
  groupOrder: 50,
  component: "Popover",
  covers: ["Popover", "container", "sheet", "controller", "cancel"],
  render() {
    const controller = createPopoverController();
    const result = signal("No result");
    const allowClose = signal(false);
    const controlled = signal(false);
    const attempts = signal(0);
    let target: HTMLElement | null = null;
    let abort: AbortController | undefined;
    return (
      <div>
        <div
          data-popup-container
          style={{ containerType: "inline-size", width: "390px", maxWidth: "100%" }}
        >
          <Popover
            id="adaptive-popover"
            presentation="auto"
            controller={controller}
            onOpenChange={(next, details) => {
              if (!next && details.reason === "escape-key" && !allowClose.value) details.cancel();
            }}
          >
            <PopoverTrigger render={(props) => <Button {...props}>Edit settings</Button>} />
            <PopoverContent keepMounted>
              <Stack gap="compact">
                <div>
                  <PopoverTitle>Settings</PopoverTitle>
                  <PopoverDescription>Change the current draft.</PopoverDescription>
                </div>
                <Input aria-label="Settings draft" />
                <div>
                  <Button
                    onClick={() => {
                      allowClose.value = true;
                    }}
                  >
                    Allow Escape
                  </Button>
                  <PopoverClose>Done</PopoverClose>
                </div>
              </Stack>
            </PopoverContent>
          </Popover>
        </div>
        <Button
          onClick={() => {
            abort = new AbortController();
            void controller.open({ payload: "request", signal: abort.signal }).then((value) => {
              result.value = value.reason;
            });
          }}
        >
          Open from code
        </Button>
        <Button onClick={() => abort?.abort()}>Abort request</Button>
        <output aria-label="Popup result">{result}</output>
        <Button>Outside action</Button>
        <Button
          onClick={() => {
            controlled.value = !controlled.value;
          }}
        >
          Override controlled state
        </Button>
        <Popover
          id="signal-popover"
          open={controlled}
          onOpenChange={(next) => {
            controlled.value = next;
          }}
        >
          <PopoverTrigger render={(props) => <Button {...props}>Signal settings</Button>} />
          <PopoverContent keepMounted>
            <PopoverTitle>Signal settings</PopoverTitle>
            <PopoverClose>Close signal settings</PopoverClose>
          </PopoverContent>
        </Popover>
        <Popover id="modal-popover" modal>
          <PopoverTrigger render={(props) => <Button {...props}>Open modal settings</Button>} />
          <PopoverContent keepMounted>
            <Stack gap="compact">
              <PopoverTitle>Modal settings</PopoverTitle>
              <Input aria-label="Modal draft" />
              <PopoverClose>Close modal settings</PopoverClose>
            </Stack>
          </PopoverContent>
        </Popover>
        <Popover
          id="transient-popover"
          dismissible={false}
          onDismissAttempt={() => {
            attempts.value++;
          }}
        >
          <PopoverTrigger render={(props) => <Button {...props}>Open transient settings</Button>} />
          <PopoverContent>
            <PopoverTitle>Transient settings</PopoverTitle>
            <Input aria-label="Transient draft" />
            <PopoverClose>Close transient settings</PopoverClose>
          </PopoverContent>
        </Popover>
        <output aria-label="Dismiss attempts">{attempts}</output>
        <div
          data-position-anchor
          ref={(element: HTMLElement) => {
            target = element;
            return () => {
              target = null;
            };
          }}
          style={{ width: "150px", height: "24px" }}
        >
          Anchor target
        </div>
        <Popover id="anchored-popover">
          <PopoverTrigger>Position against target</PopoverTrigger>
          <PopoverContent
            anchor={() => target}
            side="bottom"
            align="start"
            sideOffset={12}
            keepMounted
          >
            <PopoverTitle>Positioned content</PopoverTitle>
          </PopoverContent>
        </Popover>
        <div
          data-shadow-popup
          ref={(host: HTMLElement) => {
            const shadow = host.attachShadow({ mode: "open" });
            const container = host.ownerDocument.createElement("div");
            container.style.containerType = "inline-size";
            container.style.width = "360px";
            shadow.append(container);
            const mount = createWebRenderer(defaultRuntime).render(
              <Popover id="shadow-popover" presentation="auto">
                <PopoverTrigger>Shadow settings</PopoverTrigger>
                <PopoverContent keepMounted>
                  <PopoverTitle>Shadow settings</PopoverTitle>
                  <input aria-label="Shadow draft" />
                  <PopoverClose>Close shadow settings</PopoverClose>
                </PopoverContent>
              </Popover>,
              container,
            );
            return () => mount.unmount();
          }}
        />
      </div>
    );
  },
});

export const PopoverLiveOptionsStory = defineStory({
  id: "popover-live-options",
  title: "Popover · Live presentation and presence",
  group: "Overlays and disclosure",
  groupOrder: 50,
  component: "Popover",
  covers: ["Popover", "live options", "exit presence", "virtual anchor"],
  render() {
    const presentation = signal<"popup" | "sheet" | "auto">("popup");
    const modal = signal<boolean | "trap-focus">(false);
    const controller = createPopoverController();
    const controlled = signal(false);
    const controlledController = createPopoverController();
    const controlledResult = signal("No controlled result");
    return (
      <div>
        <style>{`
        @keyframes popup-fixture-exit { from { opacity: 1; } to { opacity: 0; } }
        #live-options[data-ending-style] { animation: popup-fixture-exit 500ms linear both; }
        @media (prefers-reduced-motion: reduce) { #live-options[data-ending-style] { animation: none; } }
      `}</style>
        <Button>Live outside action</Button>
        <Button
          onClick={() => {
            void controller.open({ anchor: { x: 350, y: 300 } });
          }}
        >
          Open at point
        </Button>
        <Popover
          id="live-options"
          presentation={presentation}
          modal={modal}
          controller={controller}
        >
          <PopoverTrigger render={(props) => <Button {...props}>Open live options</Button>} />
          <PopoverContent>
            <Stack gap="compact">
              <PopoverTitle>Live options</PopoverTitle>
              <Input aria-label="Live draft" />
              <Button
                onClick={() => {
                  presentation.value = "sheet";
                }}
              >
                Use sheet
              </Button>
              <Button
                onClick={() => {
                  presentation.value = "popup";
                }}
              >
                Use popup
              </Button>
              <Button
                onClick={() => {
                  modal.value = true;
                }}
              >
                Enable modal
              </Button>
              <Button
                onClick={() => {
                  modal.value = false;
                }}
              >
                Disable modal
              </Button>
              <Button
                onClick={() => {
                  void controller.open({ anchor: { x: 500, y: 350 } });
                }}
              >
                Move to point
              </Button>
              <PopoverClose>Close live options</PopoverClose>
            </Stack>
          </PopoverContent>
        </Popover>
        <Button
          onClick={() => {
            void controlledController.open().then((result) => {
              controlledResult.value = result.reason;
            });
          }}
        >
          Open controlled from code
        </Button>
        <output aria-label="Controlled result">{controlledResult}</output>
        <Popover
          id="controlled-live"
          open={controlled}
          controller={controlledController}
          onOpenChange={(next) => {
            controlled.value = next;
          }}
        >
          <PopoverTrigger>Open controlled live</PopoverTrigger>
          <PopoverContent>
            <PopoverTitle>Controlled live</PopoverTitle>
            <Button
              onClick={() => {
                controlled.value = false;
              }}
            >
              Override closed Signal
            </Button>
          </PopoverContent>
        </Popover>
      </div>
    );
  },
});
