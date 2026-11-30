import { h, keyed, type Child } from "meowjsx";
import { derived, mapSignal, unwrap, type MaybeSignal } from "meowjsx/signal";
import {
  ChoiceSelect,
  ComposerPanel,
  Icon,
  IconButton,
  Grid,
  Inline,
  Item,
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
import { AtSign, Ellipsis } from "meowtail/icons/lucide";

/** One execution choice in the composer's bottom row, such as the project, runner or model. */
export interface ComposerChoice {
  id: string;
  /** What is being chosen, as the control's accessible name and its tooltip: "Project". */
  label: string;
  /** A glyph before the value that says what is chosen, such as a folder for a project. */
  icon?: Child;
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
  /** One line under the label, such as what the prompt asks the agent to do. */
  description?: string;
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
  // The @ button writes the trigger character at the end of the draft and puts the caret after it,
  // so the composer opens the same suggestions typing would.
  const mention = props.triggers?.find((trigger) => trigger.char === "@");
  let composerRoot: HTMLElement | undefined;
  const openMention = () => {
    const draft = String(unwrap(props.value) ?? "");
    const next = `${draft}${draft && !/\s$/.test(draft) ? " " : ""}@`;
    props.onValueChange(next);
    requestAnimationFrame(() => {
      const input = composerRoot?.querySelector("textarea");
      if (!input) return;
      input.setSelectionRange(next.length, next.length);
      input.focus();
    });
  };
  return (
    <Stack gap="normal" style={{ maxWidth: "640px", width: "100%", marginInline: "auto" }}>
      <Stack gap="compact">
        <PageHeader title={props.heading} />
        {props.lead ? <Text variant="secondary">{props.lead}</Text> : null}
      </Stack>
      <ComposerPanel
        ref={(element: HTMLElement) => {
          composerRoot = element;
        }}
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
                  <Tag
                    tone="accent"
                    removeLabel={chip.value.removeLabel}
                    onRemove={() => chip.value.onRemove()}
                  >
                    {derived(() => chip.value.label)}
                  </Tag>
                ),
              )}
            </Inline>
          ) : undefined
        }
        trailing={
          <Inline gap="compact" align="center" wrap>
            {/* With the choices, not beside the text: a narrow composer keeps the whole row for writing. */}
            {mention ? (
              <IconButton
                size="small"
                label={mention.label ? `Reference ${mention.label.toLowerCase()}` : "Reference"}
                disabled={busy}
                onClick={openMention}
              >
                <IconSource source={AtSign} size={16} />
              </IconButton>
            ) : null}
            {(props.choices ?? []).map((choice) => (
              <ChoiceSelect
                aria-label={choice.label}
                title={choice.label}
                icon={choice.icon}
                options={choice.options}
                value={choice.value}
                searchable={choice.searchable}
                searchPlaceholder={choice.searchPlaceholder}
                placement="bottom"
                matchTriggerWidth={false}
                disabled={busy}
                onValueChange={choice.onValueChange}
              />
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
            <Grid columns="auto" minColumnWidth="compact" gap="compact">
              {props.starters.map((starter) => (
                <Item
                  as="button"
                  size="compact"
                  leading={<Icon name="arrow-up-right" size={14} />}
                  title={starter.label}
                  description={starter.description}
                  onClick={() => props.onValueChange(starter.text)}
                />
              ))}
            </Grid>
          </Stack>
        </div>
      ) : null}
    </Stack>
  );
}
