import { h } from "meowjsx/runtime";
import { derived, signal } from "meowjsx/signal";
import { uiTokens } from "meowtail/theme";
import {
  ActionRow,
  Badge,
  Button,
  createButtonController,
  Card,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogClose,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogHeaderTitle,
  DialogDescription,
  DialogHeaderDescription,
  DialogHeaderIdentity,
  DialogPanel,
  Empty,
  EmptyAction,
  EmptyIllustration,
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  Grid,
  Inline,
  Input,
  LayoutItem,
  Section,
  SectionContent,
  SectionDescription,
  SectionHeader,
  SectionTitle,
  NativeSelect,
  NativeSelectOption,
  Stack,
  Textarea,
  PageFrameHeader,
} from "meowtail";
import { Icon } from "meowtail/icons";
import { Measure, Note, Specimen, Specimens } from "./specimen";
import { defineStory } from "meowbook";

export const ButtonsStory = defineStory({
  id: "buttons",
  title: "Button · Action hierarchy",
  group: "Actions and commands",
  groupOrder: 30,
  component: "Button",
  variant: "Action hierarchy",
  description:
    "Four real button variants plus the disabled state. Use Tab to see focus; disabled buttons cannot trigger actions.",
  covers: ["Button", "primary / quiet / outline / danger", "disabled", "keyboard focus"],
  render: () => (
    <Measure width="narrow">
      <Stack data-button-composition>
        <Stack render={(part) => <header {...part} />} gap="group">
          <h2 style={{ margin: 0, fontSize: uiTokens.type.title, fontWeight: 600 }}>
            Ready to deliver this change
          </h2>
          <span style={{ color: uiTokens.ink.secondary }}>
            The primary action is clear and supporting actions step back. Every action is demoed
            locally only.
          </span>
        </Stack>
        <ActionRow>
          <Button data-action="Saved the local sample.">Save changes</Button>
          <Button variant="outline" data-action="Diff sample selected.">
            View diff
          </Button>
          <Button variant="quiet" data-action="Continue editing.">
            Continue editing
          </Button>
        </ActionRow>
        <Stack
          render={(part) => <section {...part} />}
          gap="group"
          aria-label="Actions not yet available"
        >
          <span style={{ color: uiTokens.ink.secondary, fontSize: uiTokens.type.caption }}>
            No submission target selected yet
          </span>
          <ActionRow>
            <Button disabled>Submit changes</Button>
            <Button variant="outline" disabled>
              Preview submission
            </Button>
            <Button variant="quiet" disabled>
              Undo
            </Button>
            <Button tone="danger" disabled>
              Delete
            </Button>
          </ActionRow>
        </Stack>
        <span
          style={{ color: uiTokens.ink.secondary, fontSize: uiTokens.type.caption }}
          role="status"
          data-feedback
        >
          Choose an action to see immediate feedback.
        </span>
        <Inline
          render={(part) => <section {...part} />}
          gap="section"
          aria-label="Discard draft demo"
        >
          <LayoutItem grow>
            <Stack gap="group">
              <h2 style={{ margin: 0, fontSize: uiTokens.type.body, fontWeight: 600 }}>
                Start over
              </h2>
              <span style={{ color: uiTokens.ink.secondary, fontSize: uiTokens.type.caption }}>
                Only demonstrates discarding; no real file is deleted.
              </span>
            </Stack>
          </LayoutItem>
          <LayoutItem shrink={false}>
            <Button tone="danger" data-action="Discarded the draft demo; no real file was deleted.">
              Discard local draft
            </Button>
          </LayoutItem>
        </Inline>
      </Stack>
    </Measure>
  ),
  setup({ root, report, onCleanup }) {
    const clicked = (event: Event) => {
      const button = (event.target as Element).closest<HTMLButtonElement>("[data-action]");
      if (button) {
        const message = button.dataset.action ?? "";
        root.querySelector("[data-feedback]")!.textContent = message;
        report(message);
      }
    };
    root.addEventListener("click", clicked);
    onCleanup(() => root.removeEventListener("click", clicked));
  },
});

export const ButtonSizesStory = defineStory({
  id: "button-sizes",
  title: "Button · Sizes and long text",
  group: "Actions and commands",
  groupOrder: 30,
  component: "Button",
  variant: "Sizes and long text",
  description:
    "Small, default, and large sizes plus a longer action name to observe wrapping and hit areas on a narrow canvas.",
  covers: ["Button", "Button icon sizes", "small / default / large", "long label"],
  render: () => (
    <div className="workshop-stack workshop-constrained">
      {(["small", "default", "large"] as const).map((size, index) => (
        <Specimen
          label={["Compact toolbar", "Regular actions", "Primary entry"][index]}
          align="start"
        >
          <div className="workshop-row">
            <Button size={size}>Save changes</Button>
            <Button size={size} variant="outline">
              View work outcomes
            </Button>
            <Button
              variant="quiet"
              size={size === "default" ? "icon" : (`icon-${size}` as const)}
              aria-label={`${size} search`}
            >
              <Icon name="search" />
            </Button>
            <Button
              variant="quiet"
              size={size === "default" ? "icon" : (`icon-${size}` as const)}
              aria-label={`${size} close`}
              disabled
            >
              <Icon name="x" />
            </Button>
          </div>
        </Specimen>
      ))}
      <Button size="large" variant="quiet">
        View all work outcomes awaiting review in the current project
      </Button>
    </div>
  ),
});

export const ButtonActionStory = defineStory({
  id: "button-action",
  title: "Button · Pending actions and outcomes",
  group: "Actions and commands",
  groupOrder: 30,
  component: "Button",
  description:
    "Send a local report, then complete or reject the request. The same button keeps its focus and refuses repeat sends while the result is pending.",
  covers: ["Button", "pending", "action error", "controller", "render", "RTL"],
  render: () => {
    const controller = createButtonController();
    const disabled = signal(false);
    const request = signal<ReturnType<typeof Promise.withResolvers<void>> | undefined>(undefined);
    const idle = derived(() => request.value === undefined);
    return (
      <Measure width="narrow">
        <Stack>
          <ActionRow>
            <Button
              controller={controller}
              labels={{ actionError: "The report could not be sent." }}
              disabled={disabled}
              onAction={() => {
                const current = Promise.withResolvers<void>();
                request.value = current;
                return current.promise.finally(() => (request.value = undefined));
              }}
              render={(props, state) => (
                <button {...props} type="button" disabled={state.disabled}>
                  {derived(() => (state.pending.value ? "Sending report" : "Send report"))}
                </button>
              )}
            />
            <Button variant="quiet" disabled={idle} onClick={() => request.value?.resolve()}>
              Complete request
            </Button>
            <Button
              variant="quiet"
              disabled={idle}
              onClick={() => request.value?.reject(new Error("Demo request failed"))}
            >
              Reject request
            </Button>
          </ActionRow>
          <ActionRow>
            <Button variant="quiet" onClick={() => controller.focus()}>
              Focus report action
            </Button>
            <Button variant="quiet" onClick={() => (disabled.value = !disabled.value)}>
              Toggle availability
            </Button>
          </ActionRow>
          <ActionRow dir="rtl">
            <Button>Save draft</Button>
            <Button variant="quiet">Cancel</Button>
          </ActionRow>
        </Stack>
      </Measure>
    );
  },
});

export const FieldsStory = defineStory({
  id: "fields",
  title: "Input · Normal and long labels",
  group: "Forms and selection",
  groupOrder: 40,
  component: "Input",
  variant: "Labels and descriptions",
  description:
    "Native input behavior and Field label association; long labels, helper descriptions, and multi-line content are shown together.",
  covers: ["Field", "Input", "Textarea", "NativeSelect", "label association", "long text"],
  render: () => {
    const delivery = signal("review");
    return (
      <form
        className="workshop-stack workshop-constrained"
        data-project-form
        novalidate
        onReset={() => {
          delivery.value = "review";
        }}
      >
        <Field>
          <FieldLabel>Project name</FieldLabel>
          <FieldDescription id="workshop-project-description">
            Local demo only; nothing is saved to a service.
          </FieldDescription>
          <FieldControl>
            <Input id="workshop-project" name="project" defaultValue="Meowland" required />
          </FieldControl>
        </Field>
        <Field>
          <FieldLabel>Delivery method</FieldLabel>
          <FieldDescription id="workshop-delivery-description">
            Review the diff first, then decide whether to submit.
          </FieldDescription>
          <FieldControl>
            <NativeSelect
              id="workshop-delivery"
              name="delivery"
              aria-describedby="workshop-delivery-description"
              value={delivery}
              required
              onValueChange={(next) => {
                delivery.value = next ?? "";
              }}
            >
              <NativeSelectOption value="draft">Keep draft</NativeSelectOption>
              <NativeSelectOption value="review">Review the diff first</NativeSelectOption>
              <NativeSelectOption value="export">Export results</NativeSelectOption>
            </NativeSelect>
          </FieldControl>
          <div className="workshop-foundation-field-action">
            <span>Not sure which to pick?</span>
            <Button
              variant="quiet"
              size="small"
              onClick={() => {
                delivery.value = "review";
              }}
            >
              Use recommended settings
            </Button>
          </div>
        </Field>
        <Field>
          <FieldLabel>
            Add constraints this work must follow and how you want the results checked when done
          </FieldLabel>
          <FieldControl>
            <Textarea
              id="workshop-notes"
              rows={4}
              placeholder="Write down constraints, or paste longer content…"
            />
          </FieldControl>
        </Field>
        <div className="workshop-row">
          <Button type="submit">Save project</Button>
          <Button type="reset" variant="quiet">
            Restore initial values
          </Button>
        </div>
        <Note id="project-feedback" role="status">
          Change the name and save; leave it empty to see validation feedback.
        </Note>
      </form>
    );
  },
  setup({ root, report, onCleanup }) {
    const form = root.querySelector<HTMLFormElement>("[data-project-form]")!;
    const input = root.querySelector<HTMLInputElement>("#workshop-project")!;
    // This fixture opts into native form reset; value is otherwise a live property.
    input.defaultValue = input.value;
    const feedback = root.querySelector<HTMLElement>("#project-feedback")!;
    const submit = (event: Event) => {
      event.preventDefault();
      const valid = !!input.value.trim();
      input.setAttribute("aria-invalid", String(!valid));
      input.setCustomValidity(valid ? "" : "Enter a project name");
      input.setAttribute("aria-describedby", "workshop-project-description project-feedback");
      feedback.textContent = valid
        ? `Saved "${input.value.trim()}" (local sample only).`
        : "Enter a project name; spaces alone are not enough.";
      if (!valid) input.focus();
      report(feedback.textContent);
    };
    const reset = () => {
      input.removeAttribute("aria-invalid");
      input.setCustomValidity("");
      feedback.textContent = "Restored the initial values.";
    };
    form.addEventListener("submit", submit);
    form.addEventListener("reset", reset);
    onCleanup(() => {
      form.removeEventListener("submit", submit);
      form.removeEventListener("reset", reset);
    });
  },
});

export const FieldErrorsStory = defineStory({
  id: "field-errors",
  title: "Input · Error and disabled",
  group: "Forms and selection",
  groupOrder: 40,
  component: "Input",
  variant: "Error and disabled",
  description:
    "The error description is associated with the control by a real Field; a disabled input stays readable. This sample uses a fixed error state.",
  covers: ["Field error", "aria-invalid", "aria-describedby", "Input disabled", "Textarea error"],
  render: () => (
    <div className="workshop-stack workshop-constrained">
      <Field>
        <FieldLabel>Project name</FieldLabel>
        <FieldControl>
          <Input id="workshop-invalid" defaultValue="" />
        </FieldControl>
        <FieldError>Enter a project name; spaces alone are not enough.</FieldError>
      </Field>
      <Field>
        <FieldLabel>Working directory</FieldLabel>
        <FieldDescription>The directory cannot be changed while running.</FieldDescription>
        <FieldControl>
          <Input id="workshop-disabled" value="/workspace/meowland" disabled />
        </FieldControl>
      </Field>
      <Field>
        <FieldLabel>Runtime environment</FieldLabel>
        <FieldDescription>Cannot be switched while work is in progress.</FieldDescription>
        <FieldControl>
          <NativeSelect id="workshop-disabled-select" disabled>
            <NativeSelectOption value="local-workspace">Local workspace</NativeSelectOption>
          </NativeSelect>
        </FieldControl>
      </Field>
      <Field>
        <FieldLabel>Additional notes</FieldLabel>
        <FieldControl>
          <Textarea
            id="workshop-invalid-notes"
            rows={3}
            defaultValue="A longer description that needs to be added."
          />
        </FieldControl>
        <FieldError>
          The description exceeds the length allowed by this sample; shorten it and continue.
        </FieldError>
      </Field>
    </div>
  ),
});

export const BadgesStory = defineStory({
  id: "badges",
  title: "Badge · Counts",
  group: "Feedback and labels",
  groupOrder: 80,
  component: "Badge",
  variant: "Counts",
  description: "Badge displays a count. The host can supply a formatted count such as 99+.",
  covers: [
    "Badge",
    "neutral / accent / success / warning / danger",
    "small / default",
    "zero / formatted counts / live updates",
  ],
  render: () => {
    const count = signal(0);
    return (
      <Specimens>
        <Specimen label="Live count">
          <Inline gap="group">
            <span>Unread</span>
            <Badge tone="accent">{count}</Badge>
            <Button onClick={() => count.value++}>Add unread item</Button>
          </Inline>
        </Specimen>
        <Specimen label="Regular badges">
          <Inline gap="group">
            <Badge>{0}</Badge>
            <Badge tone="accent">{3}</Badge>
            <Badge tone="success">{24}</Badge>
            <Badge tone="warning">99+</Badge>
            <Badge tone="danger">12,345</Badge>
          </Inline>
        </Specimen>
        <Specimen label="Compact badges">
          <Inline gap="group">
            <Badge size="small">{0}</Badge>
            <Badge size="small" tone="accent">
              {3}
            </Badge>
            <Badge size="small" tone="success">
              {24}
            </Badge>
            <Badge size="small" tone="warning">
              99+
            </Badge>
            <Badge size="small" tone="danger">
              12,345
            </Badge>
          </Inline>
        </Specimen>
      </Specimens>
    );
  },
});

export const EmptyStory = defineStory({
  id: "empty-state",
  title: "Empty · Description and next step",
  group: "Feedback and labels",
  groupOrder: 80,
  component: "Empty",
  variant: "Description and next step",
  description:
    "The real empty component and its action entry. The button only records the action locally; no real work is created.",
  covers: ["Empty", "title / copy / action", "illustration"],
  render: () => (
    <div className="workshop-foundation-empty-grid">
      <section className="workshop-foundation-empty-sample">
        <h2 className="workshop-section-title">No content yet · Offer a next step</h2>
        <Empty
          title="No work outcomes yet"
          copy="Tell Assistant what you want to move forward; completed outcomes appear here."
        >
          <EmptyIllustration />
          <EmptyAction>
            <Button data-empty-start>Start a conversation</Button>
          </EmptyAction>
        </Empty>
        <Note data-feedback role="status" />
      </section>
      <section className="workshop-foundation-empty-sample">
        <h2 className="workshop-section-title">All handled · No action needed</h2>
        <Empty title="No changes are awaiting review">
          <EmptyIllustration />
        </Empty>
      </section>
      <section className="workshop-foundation-empty-sample">
        <h2 className="workshop-section-title">Custom mark · Caller artwork</h2>
        <Empty title="Nothing in this folder" copy="Choose another place, or add the first file.">
          <EmptyIllustration>
            <svg viewBox="0 0 24 24" aria-hidden="true" focusable="false">
              <path
                d="M4 8h6l2 2h8v8H4z"
                fill="none"
                stroke="currentColor"
                stroke-linejoin="round"
              />
            </svg>
          </EmptyIllustration>
        </Empty>
      </section>
    </div>
  ),
  setup({ root, report, onCleanup }) {
    const button = root.querySelector<HTMLButtonElement>("[data-empty-start]");
    const click = () => {
      const message =
        "Selected starting a conversation. This component sample does not create a real conversation.";
      root.querySelector("[data-feedback]")!.textContent = message;
      report(message);
    };
    button?.addEventListener("click", click);
    onCleanup(() => button?.removeEventListener("click", click));
  },
});

export const CompactEmptyStory = defineStory({
  id: "empty-state-compact",
  title: "Empty · Local reading and editing area",
  group: "Feedback and labels",
  groupOrder: 80,
  component: "Empty",
  variant: "Local empty state and adjacent controls",
  description:
    "Page-level and local empty states share one structure; local descriptions keep a reading scale, and actions sit next to the corresponding empty area.",
  render: () => (
    <Stack>
      <Field>
        <FieldLabel>Directory filter</FieldLabel>
        <FieldControl>
          <Input id="compact-empty-filter" placeholder="Enter a file name" />
        </FieldControl>
      </Field>
      <Grid minColumnWidth="normal">
        <Card>
          <Empty
            density="compact"
            title="Select a file"
            copy="Select from the file list on the left to view full content and a local editing draft here."
          >
            <EmptyIllustration />
          </Empty>
        </Card>
        <Card>
          <Empty
            density="compact"
            title="No file changes"
            copy="There are no displayable changes in the working directory or the staging area. You can still view history; long paths do not change the reading scope of the empty state."
          >
            <EmptyIllustration />
            <EmptyAction>
              <Button variant="outline">View history</Button>
            </EmptyAction>
          </Empty>
        </Card>
      </Grid>
      <Empty
        title="The workspace is still empty"
        copy="Open an existing directory or create the first file."
      >
        <EmptyIllustration />
        <EmptyAction>
          <Button>Create file</Button>
        </EmptyAction>
      </Empty>
    </Stack>
  ),
});

export const DialogStory = defineStory({
  id: "dialog",
  title: "Dialog · Keyboard and focus return",
  group: "Overlays and disclosure",
  groupOrder: 50,
  component: "Dialog",
  variant: "Confirmation and return",
  description:
    "Uses a real dialog.showModal. Focus moves into the dialog when it opens, Escape or cancel closes it, and focus returns to the open button.",
  covers: ["Dialog", "DialogPanel / Header / Actions", "showModal", "Escape", "focus return"],
  render: () => (
    <div className="workshop-stack workshop-constrained">
      <Section titled>
        <SectionHeader>
          <SectionTitle>{"One confirmation before finishing"}</SectionTitle>
          <SectionDescription>
            {"Use Escape or cancel to return; the dangerous action keeps explicit text."}
          </SectionDescription>
        </SectionHeader>
        <SectionContent></SectionContent>
      </Section>
      <Dialog>
        <DialogTrigger
          render={(props) => (
            <Button {...props} data-open-dialog>
              Open confirmation dialog
            </Button>
          )}
        />
        <Note data-feedback role="status">
          The current work is still in progress.
        </Note>
        <DialogContent keepMounted>
          <DialogPanel>
            <PageFrameHeader>
              <DialogHeader>
                <DialogHeaderIdentity>
                  <DialogTitle
                    id="workshop-dialog-title"
                    render={(part) => <DialogHeaderTitle {...part} />}
                  >
                    {"End the current work?"}
                  </DialogTitle>
                  <DialogDescription
                    id="workshop-dialog-description"
                    render={(part) => <DialogHeaderDescription {...part} />}
                  >
                    {
                      "This is a local demo and does not affect real tasks. You can cancel and keep reviewing components."
                    }
                  </DialogDescription>
                </DialogHeaderIdentity>
              </DialogHeader>
            </PageFrameHeader>

            <DialogFooter>
              <DialogClose
                value="cancel"
                render={(props) => (
                  <Button {...props} variant="quiet" autofocus>
                    Cancel
                  </Button>
                )}
              />
              <DialogClose
                value="confirm"
                render={(props) => (
                  <Button {...props} tone="danger">
                    End work
                  </Button>
                )}
              />
            </DialogFooter>
          </DialogPanel>
        </DialogContent>
      </Dialog>
    </div>
  ),
  setup({ root, report, onCleanup }) {
    const trigger = root.querySelector<HTMLButtonElement>("[data-open-dialog]");
    const dialog = root.querySelector<HTMLDialogElement>("dialog");
    if (!trigger || !dialog) return;
    const open = () => {
      report("Dialog opened");
    };
    const close = () => {
      trigger.focus();
      const message =
        dialog.returnValue === "confirm"
          ? "The local sample ended. Reset the sample to start again."
          : "Returned; the current work continues.";
      root.querySelector("[data-feedback]")!.textContent = message;
      report(message);
    };
    trigger.addEventListener("click", open);
    dialog.addEventListener("close", close);
    onCleanup(() => {
      trigger.removeEventListener("click", open);
      dialog.removeEventListener("close", close);
    });
  },
});
