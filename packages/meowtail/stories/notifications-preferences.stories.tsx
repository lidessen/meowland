import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Checkbox,
  CheckboxInput,
  CheckboxLabel,
  Container,
  Fieldset,
  FieldsetContent,
  FieldsetLegend,
  RadioGroup,
  RadioGroupItem,
  RadioGroupItemDescription,
  RadioGroupItemLabel,
  RadioGroupLabel,
  Section,
  SectionContent,
  SectionDescription,
  SectionFooter,
  SectionHeader,
  SectionTitle,
  Stack,
  Switch,
  SwitchInput,
  SwitchLabel,
  SwitchThumb,
  SwitchTrack,
  Text,
  type CheckboxChecked,
} from "meowtail";
import { ui } from "meowtail/theme";

const FREQUENCY_OPTIONS = [
  {
    value: "instant",
    label: "Instant",
    description: "As events happen",
  },
  {
    value: "daily",
    label: "Daily digest",
    description: "Every morning at 9 AM",
  },
  {
    value: "weekly",
    label: "Weekly summary",
    description: "Mondays at 9 AM",
  },
] as const;

const FREQUENCY_LABELS = new Map<string, string>(
  FREQUENCY_OPTIONS.map((option) => [option.value, option.label]),
);

const EVENT_OPTIONS = [
  {
    name: "eventMentions",
    label: "Mentions and direct replies",
    defaultChecked: true,
  },
  {
    name: "eventReviewRequests",
    label: "Code reviews on branches you follow",
    defaultChecked: true,
  },
  {
    name: "eventDeployments",
    label: "Production deployment failures",
    defaultChecked: false,
  },
  {
    name: "eventSecurity",
    label: "Security alerts for project dependencies",
    defaultChecked: false,
  },
] as const;

export const NotificationPreferences = defineStory({
  id: "notifications-preferences",
  title: "Notification Preferences · Delivery frequency and event subscriptions",
  group: "Composition examples",
  groupOrder: 110,
  description:
    "Manage notifications immediately with a master switch, mutually exclusive frequency options, and event subscriptions controlled by a mixed-state parent checkbox. Turning notifications off disables dependent choices while preserving every selection.",
  covers: [
    "Switch immediate control",
    "RadioGroup frequency",
    "Checkbox mixed parent",
    "Disable and preserve state",
    "Wrapping option labels",
  ],
  render: () => {
    const notificationsEnabled = signal(true);
    const frequency = signal<string>("daily");
    const eventStates = EVENT_OPTIONS.map((option) => ({
      ...option,
      checked: signal<boolean>(option.defaultChecked),
    }));

    const dependentDisabled = derived(() => !notificationsEnabled.value);
    const selectedCount = derived(() =>
      eventStates.reduce((count, item) => count + (item.checked.value ? 1 : 0), 0),
    );
    const parentChecked = derived<CheckboxChecked>(() => {
      const count = selectedCount.value;
      if (count === 0) return false;
      if (count === eventStates.length) return true;
      return "indeterminate";
    });
    const statusText = derived(() => {
      if (!notificationsEnabled.value) {
        return "Paused · Your preferences are saved.";
      }
      const label = FREQUENCY_LABELS.get(frequency.value) ?? frequency.value;
      const count = selectedCount.value;
      return `${label} · ${count} of ${eventStates.length} ${count === 1 ? "event" : "events"} enabled.`;
    });

    const masterHintId = "notifications-master-hint";

    const setAllEvents = (next: boolean) => {
      for (const item of eventStates) {
        item.checked.value = next;
      }
    };

    return (
      <Container width="narrow">
        <Section titled variant="card">
          <SectionHeader>
            <SectionTitle>Notifications</SectionTitle>
            <SectionDescription>Changes take effect immediately.</SectionDescription>
          </SectionHeader>
          <SectionContent>
            <Stack gap="panel">
              <Stack gap="group" align="start">
                <Switch
                  name="notificationsEnabled"
                  checked={notificationsEnabled}
                  aria-describedby={masterHintId}
                  onCheckedChange={(next) => {
                    notificationsEnabled.value = next === true;
                  }}
                >
                  <SwitchInput />
                  <SwitchTrack>
                    <SwitchThumb />
                  </SwitchTrack>
                  <SwitchLabel>Project notifications</SwitchLabel>
                </Switch>
                <Text id={masterHintId} variant="caption">
                  Pause notifications without losing your choices.
                </Text>
              </Stack>

              <RadioGroup
                name="frequency"
                value={frequency}
                disabled={dependentDisabled}
                onValueChange={(next) => {
                  if (next !== null) frequency.value = next;
                }}
              >
                <RadioGroupLabel>Delivery frequency</RadioGroupLabel>
                {FREQUENCY_OPTIONS.map((option) => (
                  <RadioGroupItem value={option.value}>
                    <RadioGroupItemLabel>{option.label}</RadioGroupItemLabel>
                    <RadioGroupItemDescription>{option.description}</RadioGroupItemDescription>
                  </RadioGroupItem>
                ))}
              </RadioGroup>

              <Fieldset disabled={dependentDisabled}>
                <FieldsetLegend>Notify me about</FieldsetLegend>
                <FieldsetContent>
                  <Checkbox
                    name="allEvents"
                    checked={parentChecked}
                    disabled={dependentDisabled}
                    onCheckedChange={(next) => {
                      setAllEvents(next === true);
                    }}
                  >
                    <CheckboxInput />
                    <CheckboxLabel>All events</CheckboxLabel>
                  </Checkbox>
                  <Stack
                    gap="group"
                    align="start"
                    role="group"
                    aria-label="Notification events"
                    className={ui.px.panel}
                  >
                    {eventStates.map((item) => (
                      <Checkbox
                        name={item.name}
                        checked={item.checked}
                        disabled={dependentDisabled}
                        onCheckedChange={(next) => {
                          item.checked.value = next === true;
                        }}
                      >
                        <CheckboxInput />
                        <CheckboxLabel>{item.label}</CheckboxLabel>
                      </Checkbox>
                    ))}
                  </Stack>
                </FieldsetContent>
              </Fieldset>
            </Stack>
          </SectionContent>
          <SectionFooter role="status" aria-live="polite">
            {statusText}
          </SectionFooter>
        </Section>
      </Container>
    );
  },
});
