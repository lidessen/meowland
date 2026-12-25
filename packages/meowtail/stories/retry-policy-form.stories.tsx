import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Alert,
  AlertDescription,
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
  const maxAttemptsError = signal("");
  const initialDelayError = signal("");
  const maxDelayError = signal("");
  const notesError = signal("");
  const formError = signal<string | undefined>(undefined);
  const savedMessage = signal("");

  const nameController = createInputController();
  const maxAttemptsController = createNumberInputController();
  const initialDelayController = createNumberInputController();
  const maxDelayController = createNumberInputController();
  const notesController = createTextareaController();

  const fieldErrors = [nameError, maxAttemptsError, initialDelayError, maxDelayError, notesError];

  const syncFormError = () => {
    const count = fieldErrors.filter((entry) => entry.value !== "").length;
    formError.value =
      count === 0
        ? undefined
        : count === 1
          ? "Review the highlighted field and save again."
          : `Review the ${count} highlighted fields and save again.`;
  };

  const clearSaved = () => {
    if (savedMessage.value) savedMessage.value = "";
  };

  const handleSave = () => {
    const trimmedName = name.value.trim();
    const attempts = maxAttempts.value;
    const initialDelay = initialDelayMs.value;
    const maxDelay = maxDelayMs.value;
    const trimmedNotes = notes.value.trim();

    nameError.value =
      trimmedName.length === 0
        ? "Enter a policy name so your team can identify these retry settings."
        : "";

    maxAttemptsError.value =
      attempts === null
        ? `Enter a whole number of attempts between ${MAX_ATTEMPTS_MIN} and ${MAX_ATTEMPTS_MAX}.`
        : !Number.isInteger(attempts) || attempts < MAX_ATTEMPTS_MIN || attempts > MAX_ATTEMPTS_MAX
          ? `Set max attempts to a whole number between ${MAX_ATTEMPTS_MIN} and ${MAX_ATTEMPTS_MAX}.`
          : "";

    initialDelayError.value =
      initialDelay === null
        ? `Enter an initial delay between ${formatMs(INITIAL_DELAY_MIN)} and ${formatMs(INITIAL_DELAY_MAX)}.`
        : initialDelay < INITIAL_DELAY_MIN || initialDelay > INITIAL_DELAY_MAX
          ? `Set initial delay between ${formatMs(INITIAL_DELAY_MIN)} and ${formatMs(INITIAL_DELAY_MAX)}.`
          : "";

    maxDelayError.value =
      maxDelay === null
        ? `Enter a max delay between ${formatMs(MAX_DELAY_MIN)} and ${formatMs(MAX_DELAY_MAX)}.`
        : maxDelay < MAX_DELAY_MIN || maxDelay > MAX_DELAY_MAX
          ? `Set max delay between ${formatMs(MAX_DELAY_MIN)} and ${formatMs(MAX_DELAY_MAX)}.`
          : initialDelay !== null && maxDelay < initialDelay
            ? `Raise max delay to at least ${formatMs(initialDelay)}, or lower the initial delay.`
            : "";

    notesError.value =
      trimmedNotes.length === 0
        ? "Add retry notes describing when to retry and how to handle exhausted attempts."
        : "";

    syncFormError();

    const firstInvalid = [
      [nameError, () => nameController.focus()],
      [maxAttemptsError, () => maxAttemptsController.focus()],
      [initialDelayError, () => initialDelayController.focus()],
      [maxDelayError, () => maxDelayController.focus()],
      [notesError, () => notesController.focus()],
    ].find(([error]) => (error as typeof nameError).value !== "");

    if (firstInvalid) {
      savedMessage.value = "";
      (firstInvalid[1] as () => boolean)();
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
    for (const entry of fieldErrors) entry.value = "";
    formError.value = undefined;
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
        <Form aria-label="Retry policy" error={formError} onSubmit={handleSave}>
          <Field>
            <FieldLabel>Policy name</FieldLabel>
            <FieldDescription>Shown in delivery logs and alert summaries.</FieldDescription>
            <FieldControl>
              <Input
                name="name"
                value={name}
                controller={nameController}
                placeholder="e.g. Webhook delivery"
                onValueChange={(next) => {
                  name.value = next;
                  if (nameError.value) {
                    nameError.value = "";
                    syncFormError();
                  }
                  clearSaved();
                }}
              />
            </FieldControl>
            <FieldError>{nameError}</FieldError>
          </Field>

          <Field>
            <FieldLabel>Max attempts</FieldLabel>
            <FieldDescription>
              Retry attempts after a failed request ({MAX_ATTEMPTS_MIN} to {MAX_ATTEMPTS_MAX}).
            </FieldDescription>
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
                  if (maxAttemptsError.value) {
                    maxAttemptsError.value = "";
                    syncFormError();
                  }
                  clearSaved();
                }}
              >
                <NumberInputDecrement />
                <NumberInputControl />
                <NumberInputIncrement />
              </NumberInput>
            </FieldControl>
            <FieldError>{maxAttemptsError}</FieldError>
          </Field>

          <Grid minColumnWidth="compact">
            <Field>
              <FieldLabel>Initial delay (ms)</FieldLabel>
              <FieldDescription>100 to 60,000 ms before first retry.</FieldDescription>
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
                    if (initialDelayError.value) initialDelayError.value = "";
                    if (
                      maxDelayError.value.startsWith("Raise max delay") &&
                      (next === null || (maxDelayMs.value !== null && maxDelayMs.value >= next))
                    ) {
                      maxDelayError.value = "";
                    }
                    syncFormError();
                    clearSaved();
                  }}
                >
                  <NumberInputDecrement />
                  <NumberInputControl />
                  <NumberInputIncrement />
                </NumberInput>
              </FieldControl>
              <FieldError>{initialDelayError}</FieldError>
            </Field>

            <Field>
              <FieldLabel>Max delay (ms)</FieldLabel>
              <FieldDescription>At least the initial delay (500 to 300,000 ms).</FieldDescription>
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
                    if (maxDelayError.value) maxDelayError.value = "";
                    syncFormError();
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
                  if (notesError.value) {
                    notesError.value = "";
                    syncFormError();
                  }
                  clearSaved();
                }}
              />
            </FieldControl>
            <FieldError>{notesError}</FieldError>
          </Field>

          <div hidden={derived(() => !savedMessage.value)}>
            <Alert tone="success" layout="bar" priority="polite">
              <AlertDescription>{savedMessage}</AlertDescription>
            </Alert>
          </div>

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
    "Alert feedback",
    "Reset defaults",
  ],
  render: () => (
    <Container width="narrow">
      <RetryPolicyForm />
    </Container>
  ),
});
