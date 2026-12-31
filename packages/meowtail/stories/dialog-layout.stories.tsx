import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogClose,
  DialogHeader,
  DialogTitle,
  DialogHeaderTitle,
  DialogHeaderIdentity,
  DialogHeaderActions,
  DialogPanel,
  Field,
  FieldControl,
  FieldLabel,
  Input,
  Stack,
  Inline,
  PageFrame,
  PageHeader,
  SegmentedControl,
  PageFrameHeader,
} from "meowtail";
import { Icon } from "meowtail/icons";
import {
  PageHeaderCopy,
  PageHeaderTitle,
  PageHeaderDescription,
  PageHeaderActions,
} from "meowtail";
import {
  SegmentedControlLabel,
  SegmentedControlList,
  SegmentedControlItem,
  SegmentedControlItemLabel,
} from "meowtail";
import { Specimen } from "./specimen";

export const DialogLayoutStory = defineStory({
  id: "dialog-layout",
  title: "Dialog Panel · Fixed header and body scrolling",
  group: "Overlays and disclosure",
  groupOrder: 50,
  component: "DialogPanel",
  variant: "Natural height and host constraints",
  description:
    "Short forms keep their natural height; long bodies and host-constrained windows share the same page shell. Forms still use native submit and cancel.",
  covers: ["fixed header", "layout scroll owner", "intrinsic height", "host height", "native form"],
  render() {
    return (
      <Specimen
        label="Open a dialog"
        note="Each dialog keeps its title and close action fixed while the body scrolls."
      >
        <Inline gap="group">
          {(["short", "long", "limited", "workspace"] as const).map((kind) => {
            const name = {
              short: "Short form",
              long: "Long body",
              limited: "Limited height",
              workspace: "Full workspace",
            }[kind];
            return (
              <Dialog>
                <DialogTrigger
                  render={(props) => (
                    <Button
                      {...props}
                      variant="outline"
                      size={kind === "limited" ? "small" : "default"}
                    >
                      Open {name}
                    </Button>
                  )}
                />
                <DialogContent
                  keepMounted

                  style={
                    kind === "limited"
                      ? { maxHeight: "40svh" }
                      : kind === "workspace"
                        ? { height: "100dvh", maxHeight: "none" }
                        : undefined
                  }
                >
                  <DialogPanel render={(part) => <form {...part} />} method="dialog">
                    <PageFrameHeader>
                      <DialogHeader>
                        <DialogHeaderIdentity>
                          <DialogTitle
                            id={`${kind}-title`}
                            render={(part) => <DialogHeaderTitle {...part} />}
                          >{`${name} · Current item and close action`}</DialogTitle>
                        </DialogHeaderIdentity>
                        <DialogHeaderActions>
                          {
                            <DialogClose
                              value="cancel"
                              render={(props) => (
                                <Button
                                  variant="quiet"
                                  size="icon"
                                  {...props}
                                  aria-label={`Close ${name}`}
                                >
                                  <Icon name="x" />
                                </Button>
                              )}
                            />
                          }
                        </DialogHeaderActions>
                      </DialogHeader>
                    </PageFrameHeader>

                    <Stack gap="group">
                      <Field>
                        <FieldLabel>{`${name} draft`}</FieldLabel>
                        <FieldControl>
                          <Input
                            id={`${kind}-draft`}
                            name="draft"
                            defaultValue="Keep the current input"
                            required
                          />
                        </FieldControl>
                      </Field>
                      {kind !== "short" ? (
                        Array.from({ length: 24 }, (_, i) => (
                          <p>
                            Body {i + 1}: Reading content, editing the draft, and closing the window
                            stay independent; the title and close entry always belong to the same
                            top region.
                          </p>
                        ))
                      ) : (
                        <p>A short form uses only the height its content needs.</p>
                      )}
                    </Stack>
                    <Button
                      type="submit"
                      value="save"
                      size={kind === "limited" ? "small" : "default"}
                    >
                      Save {name}
                    </Button>
                  </DialogPanel>
                </DialogContent>
              </Dialog>
            );
          })}
        </Inline>
      </Specimen>
    );
  },
});

export const CatalogFrameStory = defineStory({
  id: "page-frame-catalog",
  title: "Page Frame · Wrapping title and catalog filtering",
  group: "Pages and layout",
  groupOrder: 10,
  component: "PageFrame",
  variant: "Natural header and remaining body",
  description:
    "The title, description, refresh action, and categories share their natural height; the body claims the remaining space on its own, and header controls are not clipped by percentages.",
  render() {
    const selected = signal("all");
    return (
      <div style={{ height: "var(--workshop-story-height)", minHeight: 0 }}>
        <PageFrame scrollOwner="layout">
          <PageFrameHeader>
            <Stack gap="group">
              <PageHeader>
                <PageHeaderCopy>
                  <PageHeaderTitle>{"Extension catalog"}</PageHeaderTitle>
                  <PageHeaderDescription>
                    {
                      "Browse authorized capabilities and pages; categories do not change the identity of the content."
                    }
                  </PageHeaderDescription>
                </PageHeaderCopy>
                <PageHeaderActions>
                  {<Button variant="outline">Refresh catalog</Button>}
                </PageHeaderActions>
              </PageHeader>
              <SegmentedControl
                id="catalog-kind"
                value={selected}
                onValueChange={(value) => {
                  if (value !== null) {
                    selected.value = value;
                  }
                }}
              >
                <SegmentedControlLabel>{"Catalog categories"}</SegmentedControlLabel>
                <SegmentedControlList>
                  <SegmentedControlItem value="all">
                    <SegmentedControlItemLabel>{"All"}</SegmentedControlItemLabel>
                  </SegmentedControlItem>
                  <SegmentedControlItem value="local">
                    <SegmentedControlItemLabel>{"Local"}</SegmentedControlItemLabel>
                  </SegmentedControlItem>
                  <SegmentedControlItem value="enabled">
                    <SegmentedControlItemLabel>{"Enabled"}</SegmentedControlItemLabel>
                  </SegmentedControlItem>
                </SegmentedControlList>
              </SegmentedControl>
            </Stack>
          </PageFrameHeader>

          <Stack>
            {Array.from({ length: 20 }, (_, index) => (
              <p>Catalog content {index + 1}: The main region keeps its own scroll range.</p>
            ))}
          </Stack>
        </PageFrame>
      </div>
    );
  },
});
