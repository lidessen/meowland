import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Checkbox,
  CheckboxInput,
  CheckboxLabel,
  Stack,
  Switch,
  SwitchInput,
  SwitchLabel,
  SwitchThumb,
  SwitchTrack,
} from "meowtail";

function renderGroup(direction: "ltr" | "rtl") {
  const prefix = direction === "rtl" ? "RTL " : "";
  return (
    <section dir={direction} data-testid={`toggle-${direction}`}>
      <Stack gap="group">
        <div data-testid={`checkbox-single-${direction}`}>
          <Checkbox>
            <CheckboxInput />
            <CheckboxLabel>{`Single-line ${prefix}checkbox option`}</CheckboxLabel>
          </Checkbox>
        </div>
        <div data-testid={`checkbox-multi-${direction}`}>
          <Checkbox>
            <CheckboxInput />
            <CheckboxLabel>
              {`First ${prefix}checkbox line`}
              <br />
              {`Second ${prefix}checkbox line`}
              <br />
              {`Third ${prefix}checkbox line`}
              <br />
              {`Fourth ${prefix}checkbox line`}
            </CheckboxLabel>
          </Checkbox>
        </div>
        <div data-testid={`switch-single-${direction}`}>
          <Switch>
            <SwitchInput />
            <SwitchTrack>
              <SwitchThumb />
            </SwitchTrack>
            <SwitchLabel>{`Single-line ${prefix}switch option`}</SwitchLabel>
          </Switch>
        </div>
        <div data-testid={`switch-multi-${direction}`}>
          <Switch>
            <SwitchInput />
            <SwitchTrack>
              <SwitchThumb />
            </SwitchTrack>
            <SwitchLabel>
              {`First ${prefix}switch line`}
              <br />
              {`Second ${prefix}switch line`}
              <br />
              {`Third ${prefix}switch line`}
              <br />
              {`Fourth ${prefix}switch line`}
            </SwitchLabel>
          </Switch>
        </div>
      </Stack>
    </section>
  );
}

export const ToggleAlignment = defineStory({
  id: "toggle-alignment",
  title: "Toggle alignment fixture",
  render: () => (
    <Stack gap="section">
      {renderGroup("ltr")}
      {renderGroup("rtl")}
    </Stack>
  ),
});
