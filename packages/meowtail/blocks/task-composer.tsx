import { h, keyed, type Child } from "meowjsx";
import { derived, isSignal, mapSignal, unwrap, type MaybeSignal } from "meowjsx/signal";
import {
  Button,
  Select,
  SelectTrigger,
  SelectValue,
  SelectIcon,
  SelectIndicator,
  SelectContent,
  SelectSearch,
  SelectList,
  SelectEmpty,
  Grid,
  Inline,
  Item,
  ItemLeading,
  ItemTitle,
  ItemDescription,
  ItemContent,
  Menu,
  MenuTrigger,
  MenuContent,
  PageHeader,
  Popover,
  PopoverTrigger,
  PopoverContent,
  SegmentedControl,
  Stack,
  Badge,
  Text,
  type SelectItemData,
} from "meowtail";
import {
  ComposerPanel,
  createChatComposerController,
  type PromptInputProps,
  type ComposerTrigger,
  PromptInputHint,
  PromptInputAttachments,
  PromptInputTrailing,
} from "meowtail/chat";
import { Icon } from "meowtail/icons";
import { PageHeaderCopy, PageHeaderTitle } from "meowtail";
import {
  SegmentedControlLabel,
  SegmentedControlList,
  SegmentedControlItem,
  SegmentedControlItemLabel,
} from "meowtail";
import { IconSource } from "meowtail/icons";
import { AtSign, Ellipsis, SlidersHorizontal } from "meowtail/icons/lucide";

/** One execution choice in the composer's bottom row, such as the project, runner or model. */
export interface ComposerChoice {
  id: string;
  /** What is being chosen, as the control's accessible name and its tooltip: "Project". */
  label: string;
  /** A glyph before the value that says what is chosen, such as a folder for a project. */
  icon?: Child;
  options: MaybeSignal<readonly SelectItemData[]>;
  value: MaybeSignal<string>;
  onValueChange: (value: string) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  /**
   * inline: in the composer row, for the two or three choices people change most (project, model).
   * options: in the options panel, for the rest (effort, mode, priority, runner). Inline by default.
   */
  placement?: "inline" | "options";
  /** The value that needs no mention; a panel choice set to anything else is summarized on its button. */
  defaultValue?: string;
  /** One line under the label in the panel, such as what the setting changes. */
  description?: string;
  /** A short form of the chosen value for the panel button: (label) => "High effort". */
  summary?: (label: string) => string;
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
  onValueChange: NonNullable<PromptInputProps["onValueChange"]>;
  /** Inline suggestions, such as `@` to reference another record. */
  triggers?: readonly ComposerTrigger[];
  chips?: MaybeSignal<readonly ComposerChip[]>;
  choices?: readonly ComposerChoice[];
  /** The panel button's name while every panel choice is at its default; "Options" by default. */
  optionsLabel?: string;
  /** Less common ways to submit, such as saving a draft, behind one menu. */
  more?: { label: string; items: Child };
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

const labelOf = (choice: ComposerChoice, value: string) =>
  unwrap(choice.options).find((option) => option.value === value)?.label ?? value;

/**
 * The composer's less common settings behind one button. The button names what differs from the
 * defaults ("High effort · Code"), so a changed setting is visible without opening the panel; small
 * sets are segmented, longer ones are selects, and one action puts every setting back.
 */
function ComposerOptions(props: {
  choices: readonly ComposerChoice[];
  busy: MaybeSignal<boolean>;
  label: string;
}) {
  const changed = derived(() =>
    props.choices.filter(
      (choice) => choice.defaultValue !== undefined && unwrap(choice.value) !== choice.defaultValue,
    ),
  );
  const summary = derived(() => {
    const items = changed.value.map((choice) => {
      const label = labelOf(choice, unwrap(choice.value));
      return choice.summary ? choice.summary(label) : `${choice.label}: ${label}`;
    });
    return items.length ? items.join(" · ") : props.label;
  });
  return (
    <Popover>
      <PopoverTrigger
        render={(bindings) => (
          <Button
            {...bindings}
            variant="quiet"
            size="small"
            disabled={props.busy}
            aria-label={derived(() => `${props.label}: ${summary.value}`)}
            title={summary}
          >
            <IconSource source={SlidersHorizontal} size={14} />
            <span
              style={{
                maxWidth: "180px",
                overflow: "hidden",
                textOverflow: "ellipsis",
                whiteSpace: "nowrap",
              }}
            >
              {summary}
            </span>
          </Button>
        )}
      />
      <PopoverContent keepMounted align="end" placement="bottom">
        {/* The popover panel is 300px wide; the body scrolls when the settings outgrow the screen. */}
        <Stack
          gap="section"
          style={{
            maxHeight: "min(440px, 60vh)",
            overflowY: "auto",
            padding: "4px",
            boxSizing: "border-box",
          }}
        >
          <Text variant="eyebrow">{props.label}</Text>
          {props.choices.map((choice) => {
            // A fixed set of two or three short values reads best side by side; live or longer sets
            // are selects, since their length can change under the reader.
            const values = unwrap(choice.options);
            const segmented =
              !isSignal(choice.options) &&
              values.length >= 2 &&
              values.length <= 3 &&
              values.every((option) => option.label.length <= 8);
            return (
              <Stack gap="group" style={{ flexShrink: 0, paddingBottom: "4px" }}>
                <Inline gap="group" align="center" wrap={false}>
                  {choice.icon}
                  <Text variant="label">{choice.label}</Text>
                </Inline>
                {choice.description ? <Text variant="caption">{choice.description}</Text> : null}
                {segmented ? (
                  <SegmentedControl
                    value={choice.value}
                    onValueChange={(next) => {
                      if (next !== null) choice.onValueChange(next);
                    }}
                  >
                    <SegmentedControlLabel>{choice.label}</SegmentedControlLabel>
                    <SegmentedControlList>
                      {unwrap(choice.options).map((option) => (
                        <SegmentedControlItem value={option.value}>
                          <SegmentedControlItemLabel>{option.label}</SegmentedControlItemLabel>
                        </SegmentedControlItem>
                      ))}
                    </SegmentedControlList>
                  </SegmentedControl>
                ) : (
                  <Select
                    aria-label={choice.label}
                    items={choice.options}
                    value={choice.value}
                    labels={{ search: choice.searchPlaceholder }}
                    onValueChange={(value) => {
                      if (value !== null) choice.onValueChange(value);
                    }}
                  >
                    <SelectTrigger>
                      <SelectValue />
                      <SelectIndicator />
                    </SelectTrigger>
                    <SelectContent>
                      {choice.searchable ? <SelectSearch /> : null}
                      <SelectList />
                      {choice.searchable ? <SelectEmpty /> : null}
                    </SelectContent>
                  </Select>
                )}
              </Stack>
            );
          })}
          <div
            style={{ display: mapSignal(changed, (items) => (items.length ? "block" : "none")) }}
          >
            <Button
              variant="quiet"
              size="small"
              onClick={() => {
                for (const choice of changed.value) choice.onValueChange(choice.defaultValue!);
              }}
            >
              Reset to defaults
            </Button>
          </div>
        </Stack>
      </PopoverContent>
    </Popover>
  );
}

/**
 * Starts agent work from one prompt: a heading, a composer with `@` references and context chips,
 * execution choices in its bottom row, starter prompts while the draft is empty, and feedback.
 */
export function TaskComposer(props: TaskComposerProps) {
  const empty = derived(() => !String(unwrap(props.value) ?? "").trim());
  const busy = derived(() => Boolean(unwrap(props.busy)));
  const inlineChoices = (props.choices ?? []).filter((choice) => choice.placement !== "options");
  const panelChoices = (props.choices ?? []).filter((choice) => choice.placement === "options");
  // The @ button writes the trigger character at the end of the draft and puts the caret after it,
  // so the composer opens the same suggestions typing would.
  const mention = props.triggers?.find((trigger) => trigger.char === "@");
  let composerRoot: HTMLElement | undefined;
  const composer = createChatComposerController();
  const openMention = (event: MouseEvent) => {
    const draft = String(unwrap(props.value) ?? "");
    const next = `${draft}${draft && !/\s$/.test(draft) ? " " : ""}@`;
    if (!composer.setValue(next, { reason: "imperative", event })) return;
    requestAnimationFrame(() => {
      if (composer.getValue() !== next) return;
      const input = composerRoot?.querySelector("textarea");
      if (!input) return;
      input.setSelectionRange(next.length, next.length);
      composer.focus();
    });
  };
  return (
    <Stack gap="section" style={{ maxWidth: "640px", width: "100%", marginInline: "auto" }}>
      <Stack gap="group">
        <PageHeader>
          <PageHeaderCopy>
            <PageHeaderTitle>{props.heading}</PageHeaderTitle>
          </PageHeaderCopy>
        </PageHeader>
        {props.lead ? <Text variant="secondary">{props.lead}</Text> : null}
      </Stack>
      <ComposerPanel
        labels={{ input: props.inputLabel, submit: props.submitLabel }}
        controller={composer}
        ref={(element: HTMLElement) => {
          composerRoot = element;
        }}
        value={props.value}
        onValueChange={props.onValueChange}

        placeholder={props.placeholder}

        submitOn="enter"
        submitDisabled={derived(() => busy.value || empty.value)}
        triggers={props.triggers}
        suggestionSide="bottom"
        onSubmit={(event: SubmitEvent) => {
          event.preventDefault();
          if (!busy.value && !empty.value) props.onSubmit();
        }}
      >
        <PromptInputHint>{props.hint}</PromptInputHint>
        <PromptInputAttachments>
          {props.chips ? (
            <Inline gap="group" wrap role="group" aria-label="Context">
              {keyed(
                props.chips,
                (chip) => chip.id,
                (chip) => (
                  <Badge
                    tone="accent"
                    removeLabel={chip.value.removeLabel}
                    onRemove={() => chip.value.onRemove()}
                  >
                    {derived(() => chip.value.label)}
                  </Badge>
                ),
              )}
            </Inline>
          ) : undefined}
        </PromptInputAttachments>
        <PromptInputTrailing>
          <Inline gap="group" align="center" wrap>
            {/* With the choices, not beside the text: a narrow composer keeps the whole row for writing. */}
            {mention ? (
              <Button
                variant="quiet"
                size="icon-small"
                aria-label={
                  mention.label ? `Reference ${mention.label.toLowerCase()}` : "Reference"
                }
                disabled={busy}
                onClick={openMention}
              >
                <IconSource source={AtSign} size={16} />
              </Button>
            ) : null}
            {inlineChoices.map((choice) => (
              <Select
                aria-label={choice.label}
                title={choice.label}
                items={choice.options}
                value={choice.value}
                labels={{ search: choice.searchPlaceholder }}
                disabled={busy}
                onValueChange={(value) => {
                  if (value !== null) choice.onValueChange(value);
                }}
              >
                <SelectTrigger>
                  {choice.icon ? <SelectIcon>{choice.icon}</SelectIcon> : null}
                  <SelectValue />
                  <SelectIndicator />
                </SelectTrigger>
                <SelectContent style={{ width: "max-content" }}>
                  {choice.searchable ? <SelectSearch /> : null}
                  <SelectList />
                  {choice.searchable ? <SelectEmpty /> : null}
                </SelectContent>
              </Select>
            ))}
            {panelChoices.length ? (
              <ComposerOptions
                choices={panelChoices}
                busy={busy}
                label={props.optionsLabel ?? "Options"}
              />
            ) : null}
            {props.more ? (
              <Menu>
                <MenuTrigger
                  render={(bindings) => (
                    <Button
                      variant="quiet"
                      {...bindings}
                      size="icon-small"
                      aria-label={props.more!.label}
                      disabled={busy}
                    >
                      <IconSource source={Ellipsis} size={16} />
                    </Button>
                  )}
                />
                <MenuContent align="end">{props.more.items}</MenuContent>
              </Menu>
            ) : null}
          </Inline>
        </PromptInputTrailing>
      </ComposerPanel>
      {props.children}
      {props.feedback}
      {props.starters?.length ? (
        // Stack sets its own display, so the empty-draft toggle sits on a plain wrapper.
        <div style={{ display: mapSignal(empty, (value) => (value ? "block" : "none")) }}>
          <Stack gap="group" aria-label="Starter prompts" role="group">
            <Text variant="eyebrow">Start from</Text>
            <Grid columns="auto" minColumnWidth="compact" gap="group">
              {props.starters.map((starter) => (
                <Item
                  density="compact"
                  onClick={(event: MouseEvent) => {
                    composer.setValue(starter.text, { reason: "imperative", event });
                  }}
                  render={(part) => <button {...part} type="button" />}
                >
                  <ItemLeading>{<Icon name="arrow-up-right" size={14} />}</ItemLeading>
                  <ItemContent>
                    <ItemTitle>{starter.label}</ItemTitle>
                    {starter.description != null ? (
                      <ItemDescription>{starter.description}</ItemDescription>
                    ) : null}
                  </ItemContent>
                </Item>
              ))}
            </Grid>
          </Stack>
        </div>
      ) : null}
    </Stack>
  );
}
