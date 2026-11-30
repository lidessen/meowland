import { h } from "meowjsx";
import { mapSignal, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { Switch, SwitchInput, SwitchTrack, SwitchThumb, SwitchLabel } from "meowtail";
import { Note, Specimen, Specimens } from "./specimen";

export const SwitchStory = defineStory({
  id: "switch",
  title: "Switch · On and off settings",
  component: "Switch",
  group: "Forms and selection",
  groupOrder: 40,
  description: "A native switch can keep its own state or follow a host-controlled signal.",
  covers: ["default", "controlled", "disabled"],
  render: () => {
    const enabled = signal(false);
    return (
      <Specimens>
        <Specimen label="Uncontrolled" align="start">
          <Switch defaultChecked>
            <SwitchInput />
            <SwitchTrack>
              <SwitchThumb />
            </SwitchTrack>
            <SwitchLabel>Show notifications</SwitchLabel>
          </Switch>
        </Specimen>
        <Specimen label="Controlled" align="start">
          <Switch
            checked={enabled}
            onCheckedChange={(next) => {
              enabled.value = next === true;
            }}
          >
            <SwitchInput />
            <SwitchTrack>
              <SwitchThumb />
            </SwitchTrack>
            <SwitchLabel>Enable updates</SwitchLabel>
          </Switch>
          <Note>
            {mapSignal(enabled, (value) => (value ? "Updates enabled" : "Updates disabled"))}
          </Note>
        </Specimen>
        <Specimen label="Unavailable" align="start">
          <Switch disabled>
            <SwitchInput />
            <SwitchTrack>
              <SwitchThumb />
            </SwitchTrack>
            <SwitchLabel>Automatic sync</SwitchLabel>
          </Switch>
          <Switch defaultChecked disabled>
            <SwitchInput />
            <SwitchTrack>
              <SwitchThumb />
            </SwitchTrack>
            <SwitchLabel>Required protection</SwitchLabel>
          </Switch>
        </Specimen>
      </Specimens>
    );
  },
});
