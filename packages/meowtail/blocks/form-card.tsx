import { h, type Child, type Props } from "meowjsx";
import { isSignal, mapSignal, signal, type MaybeSignal } from "meowjsx/signal";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
  Grid,
  Inline,
  Input,
  NativeSelect,
  NativeSelectOption,
  Stack,
  Text,
  Textarea,
} from "meowtail";

export interface FormCardField {
  /** The form value's name; a host can also find the control by it. */
  name: string;
  label: string;
  kind?: "text" | "select" | "textarea";
  /** A signal keeps the options live, such as the cells a runner can pick from. */
  options?: MaybeSignal<readonly { value: string; label: string }[]>;
  placeholder?: string;
  required?: boolean;
  /** Takes a whole row, such as a path or a prompt; short fields share rows. */
  wide?: boolean;
  rows?: number;
  /** One line under the control, such as what a path must point to. */
  hint?: string;
  value?: MaybeSignal<string>;
  onChange?: (value: string) => void;
  /** Leaves the field out while true, such as a provider reference outside provider mode. */
  hidden?: MaybeSignal<boolean>;
}

export interface FormCardProps {
  title: string;
  description?: string;
  /** The form's id, so a host can fill it from elsewhere ("Use in runner"). */
  id?: string;
  fields: readonly FormCardField[];
  submitLabel: string;
  busy?: MaybeSignal<boolean>;
  /** Receives the filled values, trimmed; empty optional fields are left out. */
  onSubmit: (values: Record<string, string>) => void;
  cancelLabel?: string;
  onCancel?: () => void;
  /** A quiet line at the start of the footer, such as where the result appears. */
  note?: Child;
}

function Control({ field, children: _children, ...bindings }: Props & { field: FormCardField }) {
  const change = (event: Event) =>
    field.onChange?.((event.target as HTMLInputElement | HTMLSelectElement).value);
  if (field.kind === "select")
    return (
      <NativeSelect
        {...bindings}
        name={field.name}
        required={field.required}
        value={field.value}
        onValueChange={field.onChange && ((next) => field.onChange?.(next ?? ""))}
      >
        {mapSignal(
          isSignal(field.options) ? field.options : signal(field.options ?? []),
          (options) =>
            options.map((option) => (
              <NativeSelectOption value={option.value}>{option.label}</NativeSelectOption>
            )),
        )}
      </NativeSelect>
    );
  if (field.kind === "textarea")
    return (
      <Textarea
        {...bindings}
        name={field.name}
        rows={field.rows ?? 4}
        required={field.required}
        placeholder={field.placeholder}
        onInput={change}
      />
    );
  return (
    <Input
      {...bindings}
      name={field.name}
      required={field.required}
      placeholder={field.placeholder}
      onInput={change}
    />
  );
}

function FieldView({ field, base }: { field: FormCardField; base: string }) {
  const id = `${base}-${field.name}`;
  const view = (
    <Field>
      <FieldLabel>{field.label}</FieldLabel>
      <FieldDescription>{field.hint}</FieldDescription>
      <FieldControl>
        <Control field={field} id={id} />
      </FieldControl>
    </Field>
  );
  if (field.hidden === undefined) return view;
  return isSignal(field.hidden)
    ? mapSignal(field.hidden, (hidden) => (hidden ? null : view))
    : field.hidden
      ? null
      : view;
}

let formCards = 0;

/**
 * A short operational form in a card: short fields share rows, long ones take a row each, and the
 * actions end the card. It submits trimmed values and leaves empty optional fields out.
 */
export function FormCard(props: FormCardProps): Child {
  const base = props.id ?? `form-card-${++formCards}`;
  const short = props.fields.filter((field) => !field.wide);
  const wide = props.fields.filter((field) => field.wide);
  return (
    // The form wraps the card, so the card's own parts stay its direct children and keep their spacing.
    <form
      id={props.id}
      onSubmit={(event: SubmitEvent) => {
        event.preventDefault();
        const values = Object.fromEntries(
          [...new FormData(event.currentTarget as HTMLFormElement)]
            .map(([key, value]) => [key, String(value).trim()])
            .filter(([, value]) => value),
        ) as Record<string, string>;
        props.onSubmit(values);
      }}
    >
      <Card>
        <CardHeader>
          <CardTitle>{props.title}</CardTitle>
          {props.description ? <CardDescription>{props.description}</CardDescription> : null}
        </CardHeader>
        <CardContent>
          <Stack gap="section">
            {short.length ? (
              <Grid columns="auto" minColumnWidth="compact" gap="group">
                {short.map((field) => (
                  <FieldView field={field} base={base} />
                ))}
              </Grid>
            ) : null}
            {wide.map((field) => (
              <FieldView field={field} base={base} />
            ))}
          </Stack>
        </CardContent>
        <CardFooter>
          <Inline gap="group" align="center" justify="between" wrap style={{ flex: "1" }}>
            {props.note ? <Text variant="caption">{props.note}</Text> : <span />}
            <Inline gap="group" align="center">
              {props.onCancel ? (
                <Button variant="quiet" size="small" onClick={props.onCancel}>
                  {props.cancelLabel ?? "Cancel"}
                </Button>
              ) : null}
              <Button type="submit" size="small" disabled={props.busy}>
                {props.submitLabel}
              </Button>
            </Inline>
          </Inline>
        </CardFooter>
      </Card>
    </form>
  );
}
