import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Checkbox,
  CheckboxInput,
  CheckboxLabel,
  Container,
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  Fieldset,
  FieldsetContent,
  FieldsetDescription,
  FieldsetLegend,
  Input,
  PageHeader,
  NativeSelect,
  NativeSelectOption,
  Stack,
} from "meowtail";
import { PageHeaderCopy, PageHeaderTitle, PageHeaderDescription } from "meowtail";

function deliveryPreferences() {
  const displayName = signal("Alex Morgan");
  const email = signal("alex.morgan@northstar.studio");
  const frequency = signal("daily");
  const mentions = signal(true);
  const milestones = signal(true);
  const emailError = signal<string | undefined>(undefined);
  const feedback = signal("");
  const snapshot = () => ({
    displayName: displayName.value,
    email: email.value,
    frequency: frequency.value,
    mentions: mentions.value,
    milestones: milestones.value,
  });
  const saved = signal(snapshot());
  const dirty = derived(() => JSON.stringify(snapshot()) !== JSON.stringify(saved.value));
  const status = derived(
    () =>
      feedback.value || (dirty.value ? "Unsaved changes" : "Changes apply to this preview only."),
  );
  let emailInput: HTMLInputElement | undefined;
  const edited = () => {
    feedback.value = "";
  };

  return (
    <Container width="narrow" render={(part) => <main {...part} />}>
      <Stack gap="panel">
        <PageHeader>
          <PageHeaderCopy>
            <PageHeaderTitle>{"Delivery preferences"}</PageHeaderTitle>
            <PageHeaderDescription>
              {"Choose where project updates arrive and which ones deserve your attention."}
            </PageHeaderDescription>
          </PageHeaderCopy>
        </PageHeader>
        <form
          noValidate
          aria-label="Delivery preferences"
          onSubmit={(event: Event) => {
            event.preventDefault();
            if (!emailInput?.validity.valid) {
              emailError.value = "Enter a valid email address, such as alex@northstar.studio.";
              feedback.value = "";
              // Field flushes its live message and ARIA before focus moves to the input.
              queueMicrotask(() => {
                if (!emailInput?.isConnected) return;
                emailInput.focus();
                feedback.value = "Preferences were not saved. Check the email address above.";
              });
              return;
            }
            emailError.value = undefined;
            saved.value = snapshot();
            feedback.value = "Delivery preferences saved for this preview.";
          }}
        >
          <Stack gap="panel">
            <Fieldset>
              <FieldsetLegend>Account</FieldsetLegend>
              <FieldsetDescription>
                Your name appears on the project updates you share with teammates.
              </FieldsetDescription>
              <FieldsetContent>
                <Field>
                  <FieldLabel>Full name</FieldLabel>
                  <FieldControl>
                    <Input
                      id="delivery-name"
                      name="displayName"
                      autoComplete="name"
                      value={displayName}
                      onInput={(event: Event) => {
                        displayName.value = (event.currentTarget as HTMLInputElement).value;
                        edited();
                      }}
                    />
                  </FieldControl>
                </Field>
              </FieldsetContent>
            </Fieldset>

            <Fieldset>
              <FieldsetLegend>Delivery</FieldsetLegend>
              <FieldsetDescription>
                Send project updates to the inbox you check during your working day.
              </FieldsetDescription>
              <FieldsetContent>
                <Field>
                  <FieldLabel>Email address</FieldLabel>
                  <FieldDescription>
                    Used for project updates and your scheduled digest.
                  </FieldDescription>
                  <FieldControl>
                    <Input
                      id="delivery-email"
                      name="email"
                      type="email"
                      autoComplete="email"
                      required
                      value={email}
                      ref={(input: HTMLInputElement) => {
                        emailInput = input;
                      }}
                      onInput={(event: Event) => {
                        const input = event.currentTarget as HTMLInputElement;
                        email.value = input.value;
                        if (input.validity.valid) emailError.value = undefined;
                        edited();
                      }}
                    />
                  </FieldControl>
                  <FieldError>{emailError}</FieldError>
                </Field>
                <Field>
                  <FieldLabel>Project digest</FieldLabel>
                  <FieldDescription>
                    A summary of progress, decisions, and upcoming milestones.
                  </FieldDescription>
                  <FieldControl>
                    <NativeSelect
                      id="delivery-frequency"
                      name="frequency"
                      value={frequency}
                      onValueChange={(next) => {
                        if (next === null) return;
                        frequency.value = next;
                        edited();
                      }}
                    >
                      <NativeSelectOption value="daily">
                        Every weekday at 9:00 AM
                      </NativeSelectOption>
                      <NativeSelectOption value="weekly">
                        Every Monday at 9:00 AM
                      </NativeSelectOption>
                      <NativeSelectOption value="off">
                        Do not send a project digest
                      </NativeSelectOption>
                    </NativeSelect>
                  </FieldControl>
                </Field>
              </FieldsetContent>
            </Fieldset>

            <Fieldset>
              <FieldsetLegend>Project notifications</FieldsetLegend>
              <FieldsetDescription>
                These updates arrive as they happen, separately from your digest.
              </FieldsetDescription>
              <FieldsetContent>
                <Checkbox
                  name="mentions"

                  checked={mentions}
                  onCheckedChange={(next) => {
                    mentions.value = next === true;
                    edited();
                  }}
                >
                  <CheckboxInput />
                  <CheckboxLabel>When someone mentions me or requests my review</CheckboxLabel>
                </Checkbox>
                <Checkbox
                  name="milestones"

                  checked={milestones}
                  onCheckedChange={(next) => {
                    milestones.value = next === true;
                    edited();
                  }}
                >
                  <CheckboxInput />
                  <CheckboxLabel>
                    When a project milestone is completed or its due date changes
                  </CheckboxLabel>
                </Checkbox>
              </FieldsetContent>
            </Fieldset>

            <Stack gap="group" align="start">
              <Button type="submit">Save preferences</Button>
              <span role="status" aria-live="polite" aria-atomic="true">
                {status}
              </span>
            </Stack>
          </Stack>
        </form>
      </Stack>
    </Container>
  );
}

export const SettingsWorkflowStory = defineStory({
  id: "settings-workflow",
  title: "Settings Workflow · Delivery preferences",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Continuous settings workflow",
  description:
    "Edit a local draft, submit an invalid email, correct it, and save. The field error and saved feedback stay next to the controls and action they describe.",
  covers: ["Fieldset", "live Field error", "draft editing", "save feedback", "narrow settings"],
  render: deliveryPreferences,
});
