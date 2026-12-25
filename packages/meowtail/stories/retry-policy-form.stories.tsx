import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Button,
  Container,
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  Form,
  FormActions,
  Grid,
  Input,
  NumberInput,
  NumberInputControl,
  NumberInputDecrement,
  NumberInputIncrement,
  Section,
  SectionContent,
  SectionDescription,
  SectionHeader,
  SectionTitle,
  Textarea,
  createInputController,
  createNumberInputController,
  createTextareaController,
} from "meowtail";

export interface RetryPolicyValues {
  name: string;
  maxAttempts: number;
  initialDelayMs: number;
  maxDelayMs: number;
  notes: string;
}

export interface RetryPolicyFormProps {
  /** Initial values used on mount and restored by Reset defaults. */
  defaultValues?: Partial<RetryPolicyValues>;
  /** Called with validated values after Save policy succeeds. */
  onSave?: (values: RetryPolicyValues) => void;
}

export const DEFAULT_RETRY_POLICY: Readonly<RetryPolicyValues> = {
  name: "Webhook delivery",
  maxAttempts: 3,
  initialDelayMs: 500,
  maxDelayMs: 5000,
  notes:
    "Retry rate-limited (429) and temporary server (5xx) responses. Escalate to the on-call owner if all attempts fail.",
};

const MAX_ATTEMPTS_MIN = 1;
const MAX_ATTEMPTS_MAX = 10;
const INITIAL_DELAY_MIN = 100;
const INITIAL_DELAY_MAX = 60_000;
const MAX_DELAY_MIN = 500;
const MAX_DELAY_MAX = 300_000;

function formatMs(value: number): string {
  return `${value.toLocaleString("en-US")} ms`;
}

/**
 * Reusable retry policy configuration form with field-level validation,
 * value preservation on error, calm save confirmation, and default reset.
 */
export function RetryPolicyForm({ defaultValues, onSave }: RetryPolicyFormProps = {}) {
  const initial: RetryPolicyValues = {
    ...DEFAULT_RETRY_POLICY,
    ...defaultValues,
  };

  const name = signal(initial.name);
  const maxAttempts = signal<number | null>(initial.maxAttempts);
  const initialDelayMs = signal<number | null>(initial.initialDelayMs);
  const maxDelayMs = signal<number | null>(initial.maxDelayMs);
  const notes = signal(initial.notes);

  const nameError = signal("");
  const maxAttemptsInvalid = signal(false);
  const initialDelayInvalid = signal(false);
  const maxDelayError = signal("");
  const notesError = signal("");
  const savedMessage = signal("");

  const nameController = createInputController();
  const maxAttemptsController = createNumberInputController();
  const initialDelayController = createNumberInputController();
  const maxDelayController = createNumberInputController();
  const notesController = createTextareaController();

  const clearSaved = () => {
    if (savedMessage.value) savedMessage.value = "";
  };

  const handleSave = () => {
    const trimmedName = name.value.trim();
    const attempts = maxAttempts.value;
    const initialDelay = initialDelayMs.value;
    const maxDelay = maxDelayMs.value;
    const trimmedNotes = notes.value.trim();

    nameError.value = trimmedName.length === 0 ? "Enter a policy name." : "";
    maxAttemptsInvalid.value =
      attempts === null ||
      !Number.isInteger(attempts) ||
      attempts < MAX_ATTEMPTS_MIN ||
      attempts > MAX_ATTEMPTS_MAX;
    initialDelayInvalid.value =
      initialDelay === null || initialDelay < INITIAL_DELAY_MIN || initialDelay > INITIAL_DELAY_MAX;
    maxDelayError.value =
      maxDelay === null || maxDelay < MAX_DELAY_MIN || maxDelay > MAX_DELAY_MAX
        ? "Enter a maximum delay from 500 to 300,000 ms."
        : initialDelay !== null && maxDelay < initialDelay
          ? "Maximum delay must be at least as long as the initial delay."
          : "";
    notesError.value = trimmedNotes.length === 0 ? "Describe when to retry and who to notify." : "";

    const firstInvalid = [
      [nameError.value, () => nameController.focus()],
      [maxAttemptsInvalid.value, () => maxAttemptsController.focus()],
      [initialDelayInvalid.value, () => initialDelayController.focus()],
      [maxDelayError.value, () => maxDelayController.focus()],
      [notesError.value, () => notesController.focus()],
    ] as const;
    const invalidField = firstInvalid.find(([invalid]) => invalid);

    if (invalidField) {
      clearSaved();
      invalidField[1]();
      return;
    }

    const saved: RetryPolicyValues = {
      name: trimmedName,
      maxAttempts: attempts!,
      initialDelayMs: initialDelay!,
      maxDelayMs: maxDelay!,
      notes: trimmedNotes,
    };

    savedMessage.value = `Saved "${saved.name}" (${saved.maxAttempts} ${saved.maxAttempts === 1 ? "attempt" : "attempts"}, ${formatMs(saved.initialDelayMs)} to ${formatMs(saved.maxDelayMs)} backoff).`;
    onSave?.(saved);
  };

  const handleReset = () => {
    name.value = initial.name;
    maxAttempts.value = initial.maxAttempts;
    initialDelayMs.value = initial.initialDelayMs;
    maxDelayMs.value = initial.maxDelayMs;
    notes.value = initial.notes;
    nameError.value = "";
    maxAttemptsInvalid.value = false;
    initialDelayInvalid.value = false;
    maxDelayError.value = "";
    notesError.value = "";
    savedMessage.value = "";
  };

  return (
    <Section titled variant="card">
      <SectionHeader>
        <SectionTitle>Retry policy</SectionTitle>
        <SectionDescription>
          Configure how failed webhook deliveries are retried before alerting your team.
        </SectionDescription>
      </SectionHeader>
      <SectionContent>
        <Form aria-label="Retry policy" status={savedMessage} onSubmit={handleSave}>
          <Grid minColumnWidth="compact" align="start">
            <Field>
              <FieldLabel>Policy name</FieldLabel>
              <FieldDescription>Shown in logs and alerts.</FieldDescription>
              <FieldControl>
                <Input
                  name="name"
                  value={name}
                  controller={nameController}
                  placeholder="e.g. Webhook delivery"
                  onValueChange={(next) => {
                    name.value = next;
                    nameError.value = "";
                    clearSaved();
                  }}
                />
              </FieldControl>
              <FieldError>{nameError}</FieldError>
            </Field>

            <Field invalid={maxAttemptsInvalid}>
              <FieldLabel>Max attempts</FieldLabel>
              <FieldDescription>From 1 to 10 attempts.</FieldDescription>
              <FieldControl>
                <NumberInput
                  name="maxAttempts"
                  value={maxAttempts}
                  min={MAX_ATTEMPTS_MIN}
                  max={MAX_ATTEMPTS_MAX}
                  step={1}
                  controller={maxAttemptsController}
                  labels={{
                    decrease: "Decrease max attempts",
                    increase: "Increase max attempts",
                  }}
                  onValueChange={(next) => {
                    maxAttempts.value = next;
                    maxAttemptsInvalid.value = false;
                    clearSaved();
                  }}
                >
                  <NumberInputDecrement />
                  <NumberInputControl />
                  <NumberInputIncrement />
                </NumberInput>
              </FieldControl>
              <FieldError hidden={derived(() => !maxAttemptsInvalid.value)}>
                Enter 1 to 10 attempts.
              </FieldError>
            </Field>

            <Field invalid={initialDelayInvalid}>
              <FieldLabel>Initial delay (ms)</FieldLabel>
              <FieldDescription>100 to 60,000 ms.</FieldDescription>
              <FieldControl>
                <NumberInput
                  name="initialDelayMs"
                  value={initialDelayMs}
                  min={INITIAL_DELAY_MIN}
                  max={INITIAL_DELAY_MAX}
                  step={100}
                  controller={initialDelayController}
                  labels={{
                    decrease: "Decrease initial delay",
                    increase: "Increase initial delay",
                  }}
                  onValueChange={(next) => {
                    initialDelayMs.value = next;
                    initialDelayInvalid.value = false;
                    const maximum = maxDelayMs.value;
                    if (
                      maximum !== null &&
                      maximum >= MAX_DELAY_MIN &&
                      maximum <= MAX_DELAY_MAX &&
                      (next === null || maximum >= next)
                    ) {
                      maxDelayError.value = "";
                    }
                    clearSaved();
                  }}
                >
                  <NumberInputDecrement />
                  <NumberInputControl />
                  <NumberInputIncrement />
                </NumberInput>
              </FieldControl>
              <FieldError hidden={derived(() => !initialDelayInvalid.value)}>
                Enter an initial delay from 100 to 60,000 ms.
              </FieldError>
            </Field>

            <Field>
              <FieldLabel>Max delay (ms)</FieldLabel>
              <FieldDescription>500 to 300,000 ms.</FieldDescription>
              <FieldControl>
                <NumberInput
                  name="maxDelayMs"
                  value={maxDelayMs}
                  min={MAX_DELAY_MIN}
                  max={MAX_DELAY_MAX}
                  step={500}
                  controller={maxDelayController}
                  labels={{
                    decrease: "Decrease max delay",
                    increase: "Increase max delay",
                  }}
                  onValueChange={(next) => {
                    maxDelayMs.value = next;
                    maxDelayError.value = "";
                    clearSaved();
                  }}
                >
                  <NumberInputDecrement />
                  <NumberInputControl />
                  <NumberInputIncrement />
                </NumberInput>
              </FieldControl>
              <FieldError>{maxDelayError}</FieldError>
            </Field>
          </Grid>

          <Field>
            <FieldLabel>Retry notes</FieldLabel>
            <FieldDescription>
              Explain which failures to retry and what to do when attempts run out.
            </FieldDescription>
            <FieldControl>
              <Textarea
                name="notes"
                rows={3}
                value={notes}
                controller={notesController}
                placeholder="Describe retry scope and escalation steps"
                onValueChange={(next) => {
                  notes.value = next;
                  notesError.value = "";
                  clearSaved();
                }}
              />
            </FieldControl>
            <FieldError>{notesError}</FieldError>
          </Field>

          <FormActions>
            <Button type="button" variant="outline" onClick={handleReset}>
              Reset defaults
            </Button>
            <Button type="submit">Save policy</Button>
          </FormActions>
        </Form>
      </SectionContent>
    </Section>
  );
}

export const RetryPolicyFormStory = defineStory({
  id: "retry-policy-form",
  title: "Retry Policy · Configure backoff and escalation",
  group: "Composition examples",
  groupOrder: 110,
  description:
    "Edit a webhook retry policy with stepper-enabled numeric controls, actionable field validation that preserves drafts, calm save feedback, and default reset.",
  covers: [
    "Form",
    "Field validation",
    "NumberInput stepper",
    "Input",
    "Textarea",
    "Form status",
    "Reset defaults",
  ],
  render: () => (
    <Container width="narrow">
      <RetryPolicyForm />
    </Container>
  ),
});
