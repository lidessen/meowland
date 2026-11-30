import { h, keyed, type Child } from "meowjsx";
import { derived, mapSignal, unwrap, type MaybeSignal } from "meowjsx/signal";
import {
  Button,
  ChoiceSelect,
  ComposerPanel,
  Icon,
  IconButton,
  Inline,
  Menu,
  PageHeader,
  Stack,
  Tag,
  Text,
  type ChoiceOption,
  type ComposerTrigger,
  type MenuEntry,
} from "meowtail";
import { IconSource } from "meowtail/icons";
import { Ellipsis } from "meowtail/icons/lucide";

/** One execution choice in the composer's bottom row, such as the project, runner or model. */
export interface ComposerChoice {
  id: string;
  /** A short visible word before the control: "Project", "Runner". */
  label: string;
  options: MaybeSignal<readonly ChoiceOption[]>;
  value: MaybeSignal<string>;
  onValueChange: (value: string) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
}

/** Context attached to the draft: a referenced record, the parent it will be created under. */
export interface ComposerChip {
  id: string;
  label: string;
  /** Accessible name of the remove control: "Remove reference t-101". */
  removeLabel: string;
  onRemove: () => void;
}

/** A prompt to start from while the draft is empty; choosing it fills the draft. */
export interface ComposerStarter {
  label: string;
  text: string;
}

export interface TaskComposerProps {
  heading: MaybeSignal<string>;
  /** One quiet line under the heading, such as where the work will run. */
  lead?: Child;
  inputLabel: string;
  placeholder: string;
  /** The draft; the host owns it so it can read references and clear it after creating. */
  value: MaybeSignal<string>;
  onValueChange: (value: string) => void;
  /** Inline suggestions, such as `@` to reference another record. */
  triggers?: readonly ComposerTrigger[];
  chips?: MaybeSignal<readonly ComposerChip[]>;
  choices?: readonly ComposerChoice[];
  /** Less common ways to submit, such as saving a draft, behind one menu. */
  more?: { label: string; items: readonly MenuEntry[] };
  submitLabel: string;
  hint?: string;
  busy?: MaybeSignal<boolean>;
  onSubmit: () => void;
  starters?: readonly ComposerStarter[];
  /** What happened after a submit: an error, or a link to the created record. */
  feedback?: Child;
  /** Extra controls under the composer, such as a field for a new project name. */
  children?: Child;
}

/**
 * Starts agent work from one prompt: a heading, a composer with `@` references and context chips,
 * execution choices in its bottom row, starter prompts while the draft is empty, and feedback.
 */
export function TaskComposer(props: TaskComposerProps) {
  const empty = derived(() => !String(unwrap(props.value) ?? "").trim());
  const busy = derived(() => Boolean(unwrap(props.busy)));
  return (
    <Stack gap="normal" style={{ maxWidth: "640px", width: "100%", marginInline: "auto" }}>
      <Stack gap="compact">
        <PageHeader title={props.heading} />
        {props.lead ? <Text variant="secondary">{props.lead}</Text> : null}
      </Stack>
      <ComposerPanel
        value={props.value}
        onValueChange={props.onValueChange}
        inputLabel={props.inputLabel}
        placeholder={props.placeholder}
        submitLabel={props.submitLabel}
        submitOn="enter"
        submitDisabled={derived(() => busy.value || empty.value)}
        triggers={props.triggers}
        suggestionPlacement="bottom"
        hint={props.hint}
        onSubmit={(event: SubmitEvent) => {
          event.preventDefault();
          if (!busy.value && !empty.value) props.onSubmit();
        }}
        attachments={
          props.chips ? (
            <Inline gap="compact" wrap role="group" aria-label="Context">
              {keyed(
                props.chips,
                (chip) => chip.id,
                (chip) => (
                  <Inline gap="none" align="center" wrap={false}>
                    <Tag tone="accent">{derived(() => chip.value.label)}</Tag>
                    <IconButton
                      size="small"
                      label={derived(() => chip.value.removeLabel)}
                      onClick={() => chip.value.onRemove()}
                    >
                      <Icon name="x" size={12} />
                    </IconButton>
                  </Inline>
                ),
              )}
            </Inline>
          ) : undefined
        }
        trailing={
          <Inline gap="compact" align="center" wrap>
            {(props.choices ?? []).map((choice) => (
              <Inline gap="none" align="center" wrap={false}>
                <Text variant="caption">{choice.label}</Text>
                <ChoiceSelect
                  aria-label={choice.label}
                  options={choice.options}
                  value={choice.value}
                  searchable={choice.searchable}
                  searchPlaceholder={choice.searchPlaceholder}
                  placement="bottom"
                  matchTriggerWidth={false}
                  disabled={busy}
                  onValueChange={choice.onValueChange}
                />
              </Inline>
            ))}
            {props.more ? (
              <Menu
                align="end"
                items={props.more.items}
                trigger={(bindings) => (
                  <IconButton {...bindings} size="small" label={props.more!.label} disabled={busy}>
                    <IconSource source={Ellipsis} size={16} />
                  </IconButton>
                )}
              />
            ) : null}
          </Inline>
        }
      />
      {props.children}
      {props.feedback}
      {props.starters?.length ? (
        // Stack sets its own display, so the empty-draft toggle sits on a plain wrapper.
        <div style={{ display: mapSignal(empty, (value) => (value ? "block" : "none")) }}>
          <Stack gap="compact" aria-label="Starter prompts" role="group">
            <Text variant="eyebrow">Start from</Text>
            <Inline gap="compact" wrap>
              {props.starters.map((starter) => (
                <Button
                  variant="outline"
                  size="small"
                  onClick={() => props.onValueChange(starter.text)}
                >
                  {starter.label}
                </Button>
              ))}
            </Inline>
          </Stack>
        </div>
      ) : null}
    </Stack>
  );
}
