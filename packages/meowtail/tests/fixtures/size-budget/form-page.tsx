import { createRuntime, h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { applyTheme, mountStyles } from "meowcss/web";
import {
  Button,
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
  Checkbox,
  CheckboxInput,
  CheckboxLabel,
  Field,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldLabel,
  Fieldset,
  FieldsetContent,
  FieldsetDescription,
  FieldsetLegend,
  Form,
  FormActions,
  Input,
  Select,
  SelectContent,
  SelectIndicator,
  SelectList,
  SelectTrigger,
  SelectValue,
  Stack,
  Switch,
  SwitchInput,
  SwitchLabel,
  SwitchThumb,
  SwitchTrack,
  Textarea,
} from "meowtail";
import { Icon } from "meowtail/icons";
import { createMeowtail } from "meowtail/registry";
import { defineMeowtailTheme, type MeowtailTheme } from "meowtail/theme";
import { installFocusModality } from "meowtail/web";

const regions = [
  { value: "us", label: "United States" },
  { value: "eu", label: "Europe" },
] as const;

export function mountFormPage(root: HTMLElement, theme: MeowtailTheme): () => void {
  const doc = root.ownerDocument;
  const runtime = createRuntime({ plugins: [createMeowtail()] });
  const web = createWebRenderer(runtime);
  const stopStyles = mountStyles(doc, theme.cssText);
  const stopTheme = applyTheme(root, theme);
  const stopFocus = installFocusModality(doc);

  const name = signal("Alex Morgan");
  const email = signal("alex@example.com");
  const notes = signal("");
  const region = signal<string | null>("us");
  const digest = signal(true);
  const alerts = signal(false);
  const emailError = signal<string | undefined>(undefined);
  const status = signal<string | undefined>(undefined);

  try {
    const view = web.render(
      <Card>
        <CardHeader>
          <CardTitle>Workspace settings</CardTitle>
          <CardDescription>Update delivery preferences.</CardDescription>
        </CardHeader>
        <CardContent>
          <Form
            status={status}
            onSubmit={(data) => {
              emailError.value = undefined;
              status.value = `Saved settings for ${String(data.get("name") ?? name.value)}.`;
            }}
          >
            <Stack gap="section">
              <Fieldset>
                <FieldsetLegend>Profile</FieldsetLegend>
                <FieldsetDescription>Contact details for receipts.</FieldsetDescription>
                <FieldsetContent>
                  <Field>
                    <FieldLabel>Name</FieldLabel>
                    <FieldControl>
                      <Input
                        name="name"
                        value={name}
                        onValueChange={(next) => {
                          name.value = next;
                        }}
                      />
                    </FieldControl>
                    <FieldDescription>Shown on notifications.</FieldDescription>
                  </Field>
                  <Field>
                    <FieldLabel>Email</FieldLabel>
                    <FieldControl>
                      <Input
                        name="email"
                        type="email"
                        value={email}
                        onValueChange={(next) => {
                          email.value = next;
                        }}
                      />
                    </FieldControl>
                    <FieldError>{emailError}</FieldError>
                  </Field>
                  <Field>
                    <FieldLabel>Region</FieldLabel>
                    <FieldControl>
                      <Select
                        name="region"
                        items={regions}
                        value={region}
                        onValueChange={(next) => {
                          region.value = next;
                        }}
                      >
                        <SelectTrigger>
                          <SelectValue />
                          <SelectIndicator />
                        </SelectTrigger>
                        <SelectContent>
                          <SelectList />
                        </SelectContent>
                      </Select>
                    </FieldControl>
                  </Field>
                  <Field>
                    <FieldLabel>Notes</FieldLabel>
                    <FieldControl>
                      <Textarea
                        name="notes"
                        value={notes}
                        onValueChange={(next) => {
                          notes.value = next;
                        }}
                      />
                    </FieldControl>
                  </Field>
                  <Checkbox
                    name="digest"
                    checked={digest}
                    onCheckedChange={(next) => {
                      digest.value = next === true;
                    }}
                  >
                    <CheckboxInput />
                    <CheckboxLabel>Weekly digest</CheckboxLabel>
                  </Checkbox>
                  <Switch
                    name="alerts"
                    checked={alerts}
                    onCheckedChange={(next) => {
                      alerts.value = next;
                    }}
                  >
                    <SwitchInput />
                    <SwitchTrack>
                      <SwitchThumb />
                    </SwitchTrack>
                    <SwitchLabel>Instant alerts</SwitchLabel>
                  </Switch>
                </FieldsetContent>
              </Fieldset>
              <FormActions>
                <Button type="submit">
                  <Icon name="check" />
                  Save
                </Button>
              </FormActions>
            </Stack>
          </Form>
        </CardContent>
      </Card>,
      root,
    );

    return () => {
      view.unmount();
      stopFocus();
      stopTheme();
      stopStyles();
    };
  } catch (error) {
    stopFocus();
    stopTheme();
    stopStyles();
    throw error;
  }
}

export function mountForm(root: HTMLElement): () => void {
  return mountFormPage(root, defineMeowtailTheme());
}
