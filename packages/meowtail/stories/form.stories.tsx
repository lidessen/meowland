import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Select,
  SelectContent,
  SelectIndicator,
  SelectList,
  SelectTrigger,
  SelectValue,
  Field,
  FieldControl,
  FieldDescription,
  FieldLabel,
  Form,
  FormActions,
  Input,
  Switch,
  SwitchInput,
  SwitchTrack,
  SwitchThumb,
  SwitchLabel,
} from "meowtail";
import { Measure, Note, Specimen, Specimens } from "./specimen";

export const FormStory = defineStory({
  id: "form",
  title: "Form · Validate, save and cancel",
  group: "Forms and selection",
  groupOrder: 40,
  component: "Form",
  description:
    "Native validation runs first and focuses the first invalid field; a valid submit hands the host its FormData. The host reports saving, a failure or a receipt, and nothing is reset.",
  covers: ["Form validation", "Form busy", "Form error", "Form status", "Form cancel"],
  render: () => {
    const busy = signal(false);
    const error = signal<string | undefined>(undefined);
    const status = signal<string | undefined>(undefined);
    const cancelled = signal("");
    return (
      <Specimens>
        <Specimen
          label="Connection settings"
          note="Use a host containing “fail” to see a server error."
        >
          <Measure width="narrow">
            <Form
              busy={busy}
              error={error}
              status={status}
              submitLabel="Save connection"
              busyLabel="Saving connection…"
              onCancel={() => {
                cancelled.value = "Cancelled; your edits are still here.";
              }}
              onSubmit={(data) => {
                error.value = undefined;
                status.value = undefined;
                cancelled.value = "";
                busy.value = true;
                setTimeout(() => {
                  busy.value = false;
                  const host = String(data.get("host"));
                  if (host.includes("fail")) error.value = `Could not reach ${host}.`;
                  else status.value = `Saved ${data.get("name")} (${data.get("region")}).`;
                }, 700);
              }}
            >
              <Field>
                <FieldLabel>Connection name</FieldLabel>
                <FieldControl>
                  <Input name="name" required defaultValue="Production" />
                </FieldControl>
              </Field>
              <Field>
                <FieldLabel>Host</FieldLabel>
                <FieldDescription>Including the scheme, for example https://…</FieldDescription>
                <FieldControl>
                  <Input name="host" type="url" required placeholder="https://api.example.com" />
                </FieldControl>
              </Field>
              <Field>
                <FieldLabel>Region</FieldLabel>
                <FieldControl>
                  <Select
                    name="region"
                    required
                    items={[
                      { value: "eu", label: "Europe" },
                      { value: "us", label: "United States" },
                    ]}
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
              <Switch name="verify" defaultChecked>
                <SwitchInput />
                <SwitchTrack>
                  <SwitchThumb />
                </SwitchTrack>
                <SwitchLabel>Verify certificates</SwitchLabel>
              </Switch>
              <FormActions />
            </Form>
            <Note role="status">{cancelled}</Note>
          </Measure>
        </Specimen>
      </Specimens>
    );
  },
});
