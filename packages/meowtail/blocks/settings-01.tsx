import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { render } from "meowjsx/web";
import {
  ActionRow,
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
  Icon,
  Input,
  NativeSelect,
  NativeSelectOption,
  PageHeader,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  mountRegionLayout,
  SidebarContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuIcon,
  SidebarMenuItem,
  SidebarMenuLabel,
  Stack,
} from "meowtail";
import { uiTokens } from "meowtail/theme";

/* Scenario data. A real app loads the saved settings and sends the changes to its own backend. */
const sections = [
  { id: "account", label: "Account", icon: "user-round" },
  { id: "delivery", label: "Delivery", icon: "message-square" },
  { id: "notifications", label: "Notifications", icon: "eye" },
] as const;

/**
 * Settings in sections: a side navigation, one form with a draft that can be saved or reverted,
 * a live field error and a save bar that stays in view while the form scrolls.
 */
export function SettingsWithNavigation() {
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
    () => feedback.value || (dirty.value ? "Unsaved changes" : "All changes saved"),
  );
  let emailInput: HTMLInputElement | undefined;
  const edited = () => {
    feedback.value = "";
  };

  return (
    <Container width="wide" style={{ height: "100%", minHeight: 0 }}>
      <div
        style={{ height: "100%", minHeight: 0 }}
        ref={(host: HTMLElement) => {
          // Regions: a compact navigation column beside a form that fills the rest. Below the
          // layout's minimum width the regions stack and the save bar stays last.
          const surface = mountRegionLayout(
            host,
            {
              areas: [
                ["header", "header"],
                ["nav", "form"],
                ["bar", "bar"],
              ],
              columns: ["compact", "fill"],
              rows: ["content", "fill", "content"],
              gap: "section",
              regions: {
                header: { compactRow: "content" },
                nav: { compactRow: "content" },
                form: {},
                bar: { compactRow: "content" },
              },
            },
            { labels: { regions: { form: "Settings form" } } },
          );
          const mounts = [
            render(
              <PageHeader>
                <PageHeaderCopy>
                  <PageHeaderTitle>Settings</PageHeaderTitle>
                  <PageHeaderDescription>
                    Choose where project updates arrive and which ones deserve your attention.
                  </PageHeaderDescription>
                </PageHeaderCopy>
              </PageHeader>,
              surface.regions.header!,
            ),
            render(
              <SidebarContent aria-label="Settings sections">
                <SidebarMenu>
                  {sections.map((section, index) => (
                    <SidebarMenuItem>
                      <SidebarMenuButton
                        current={index === 0}
                        render={(bindings) => <a {...bindings} href={`#${section.id}`} />}
                      >
                        <SidebarMenuIcon>
                          <Icon name={section.icon} />
                        </SidebarMenuIcon>
                        <SidebarMenuLabel>{section.label}</SidebarMenuLabel>
                      </SidebarMenuButton>
                    </SidebarMenuItem>
                  ))}
                </SidebarMenu>
              </SidebarContent>,
              surface.regions.nav!,
            ),
            render(
              <form
                id="settings-01-form"
                noValidate
                aria-label="Settings"
                onSubmit={(event: Event) => {
                  event.preventDefault();
                  if (!emailInput?.validity.valid) {
                    emailError.value =
                      "Enter a valid email address, such as alex@northstar.studio.";
                    feedback.value = "";
                    // Field flushes its live message and ARIA before focus moves to the input.
                    queueMicrotask(() => {
                      if (!emailInput?.isConnected) return;
                      emailInput.focus();
                      feedback.value = "Settings were not saved. Check the email address above.";
                    });
                    return;
                  }
                  emailError.value = undefined;
                  saved.value = snapshot();
                  feedback.value = "Settings saved.";
                }}
              >
                {/* The form keeps the content measure and the start edge it shares with the header and navigation. */}
                <Stack gap="panel" style={{ maxWidth: String(uiTokens.layout.containerContent) }}>
                  <Fieldset id="account">
                    <FieldsetLegend>Account</FieldsetLegend>
                    <FieldsetDescription>
                      Your name appears on the project updates you share with teammates.
                    </FieldsetDescription>
                    <FieldsetContent>
                      <Field>
                        <FieldLabel>Full name</FieldLabel>
                        <FieldControl>
                          <Input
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

                  <Fieldset id="delivery">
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

                  <Fieldset id="notifications">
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
                        <CheckboxLabel>
                          When someone mentions me or requests my review
                        </CheckboxLabel>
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
                </Stack>
              </form>,
              surface.regions.form!,
            ),
            render(
              <ActionRow>
                <span role="status" aria-live="polite" aria-atomic="true">
                  {status}
                </span>
                <Button
                  variant="quiet"
                  disabled={derived(() => !dirty.value)}
                  onClick={() => {
                    const previous = saved.value;
                    displayName.value = previous.displayName;
                    email.value = previous.email;
                    frequency.value = previous.frequency;
                    mentions.value = previous.mentions;
                    milestones.value = previous.milestones;
                    emailError.value = undefined;
                    feedback.value = "";
                  }}
                >
                  Discard changes
                </Button>
                <Button type="submit" form="settings-01-form">
                  Save changes
                </Button>
              </ActionRow>,
              surface.regions.bar!,
            ),
          ];
          return () => {
            for (const mount of mounts) mount.unmount();
            surface.dispose();
          };
        }}
      />
    </Container>
  );
}
