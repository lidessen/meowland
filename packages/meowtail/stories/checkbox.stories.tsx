import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  ActionRow,
  Button,
  Checkbox,
  CheckboxInput,
  CheckboxLabel,
  createCheckboxController,
  Field,
  FieldControl,
  FieldLabel,
  Stack,
  Switch,
  SwitchInput,
  SwitchTrack,
  SwitchThumb,
  SwitchLabel,
} from "meowtail";

export const CheckboxStory = defineStory({
  id: "toggles",
  title: "Checkbox · Checkboxes and switches",
  group: "Forms and selection",
  groupOrder: 40,
  component: "Checkbox",
  description:
    "Activate labels, toggle with the space bar and reset the form; a controlled switch leaves it to the caller to accept a change.",
  covers: ["Checkbox native label/required/reset", "Switch controlled/disabled/keyboard"],
  render: () => {
    const checked = signal(true);
    const source = signal("none");
    const fieldsetControl = createCheckboxController();
    return (
      <form onSubmit={(event: Event) => event.preventDefault()}>
        <Stack>
          <Checkbox name="remember" defaultChecked>
            <CheckboxInput />
            <CheckboxLabel>Save this choice</CheckboxLabel>
          </Checkbox>
          <Checkbox name="confirm" required>
            <CheckboxInput />
            <CheckboxLabel>Required before submitting</CheckboxLabel>
          </Checkbox>
          <Checkbox disabled>
            <CheckboxInput />
            <CheckboxLabel>Currently unavailable</CheckboxLabel>
          </Checkbox>
          <Checkbox
            name="mixed"
            required
            defaultChecked="indeterminate"
            onCheckedChange={(_next, details) => {
              source.value = details.source;
            }}
          >
            <CheckboxInput />
            <CheckboxLabel>Some children selected</CheckboxLabel>
          </Checkbox>
          <Checkbox readOnly defaultChecked>
            <CheckboxInput />
            <CheckboxLabel>Read only choice</CheckboxLabel>
          </Checkbox>
          <fieldset disabled>
            <Checkbox name="fieldset-choice" controller={fieldsetControl}>
              <CheckboxInput />
              <CheckboxLabel>Fieldset disabled choice</CheckboxLabel>
            </Checkbox>
          </fieldset>
          <Field>
            <FieldControl>
              <Checkbox>
                <CheckboxInput id="field-toggle-input" />
              </Checkbox>
            </FieldControl>
            <FieldLabel>Field choice</FieldLabel>
          </Field>
          <button
            id="try-disabled-toggle"
            hidden
            type="button"
            onClick={() => {
              source.value = String(fieldsetControl.setChecked(true));
            }}
          />
          <output id="toggle-source" hidden>
            {source}
          </output>
          <Switch name="tools" defaultChecked>
            <SwitchInput />
            <SwitchTrack>
              <SwitchThumb />
            </SwitchTrack>
            <SwitchLabel>Show tool process</SwitchLabel>
          </Switch>
          <Switch
            name="notifications"
            checked={checked}
            onCheckedChange={(next) => {
              checked.value = next === true;
            }}
          >
            <SwitchInput />
            <SwitchTrack>
              <SwitchThumb />
            </SwitchTrack>
            <SwitchLabel>Notifications (controlled)</SwitchLabel>
          </Switch>
          <Switch checked={true}>
            <SwitchInput />
            <SwitchTrack>
              <SwitchThumb />
            </SwitchTrack>
            <SwitchLabel>Always on (rejects changes)</SwitchLabel>
          </Switch>
          <Switch disabled>
            <SwitchInput />
            <SwitchTrack>
              <SwitchThumb />
            </SwitchTrack>
            <SwitchLabel>Unavailable</SwitchLabel>
          </Switch>
          <ActionRow>
            <Button type="reset" variant="outline">
              Reset
            </Button>
            <Button type="submit">Confirm</Button>
          </ActionRow>
        </Stack>
      </form>
    );
  },
});
