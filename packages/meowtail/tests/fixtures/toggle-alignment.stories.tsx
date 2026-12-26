import { Fragment, h } from "meowjsx";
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

function renderSwitch(direction: "ltr" | "rtl", multiline: boolean, labelFirst: boolean) {
  const prefix = direction === "rtl" ? "RTL " : "";
  const kind = multiline ? "multi" : "single";
  const label = (
    <SwitchLabel>
      {multiline ? (
        <Fragment>
          {`First ${prefix}switch line`}
          <br />
          {`Second ${prefix}switch line`}
          <br />
          {`Third ${prefix}switch line`}
          <br />
          {`Fourth ${prefix}switch line`}
        </Fragment>
      ) : (
        `Single-line ${prefix}switch option`
      )}
    </SwitchLabel>
  );
  const input = <SwitchInput />;
  const track = (
    <SwitchTrack>
      <SwitchThumb />
    </SwitchTrack>
  );
  return (
    <div data-testid={`switch-${labelFirst ? "label-first-" : ""}${kind}-${direction}`}>
      <Switch>
        {labelFirst ? (
          <Fragment>
            {label}
            {input}
            {track}
          </Fragment>
        ) : (
          <Fragment>
            {input}
            {track}
            {label}
          </Fragment>
        )}
      </Switch>
    </div>
  );
}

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
        {renderSwitch(direction, false, false)}
        {renderSwitch(direction, true, false)}
        {renderSwitch(direction, false, true)}
        {renderSwitch(direction, true, true)}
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
