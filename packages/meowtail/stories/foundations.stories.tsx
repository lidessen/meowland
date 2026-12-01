import { uiTokens } from "meowtail/theme";
import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Fieldset,
  FieldsetContent,
  FieldsetDescription,
  FieldsetLegend,
  Field,
  FieldControl,
  FieldLabel,
  Input,
  NativeSelect,
  NativeSelectOption,
  AspectRatio,
  Separator,
  Text,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
  Button,
  Stack,
  Inline,
} from "meowtail";
import { Measure, Specimen, Specimens } from "./specimen";

export const Fieldsets = defineStory({
  id: "field-group",
  title: "Fieldset · Legend and whole-group disabled",
  group: "Forms and selection",
  groupOrder: 40,
  component: "Fieldset",
  variant: "Field relationships",
  description:
    "Uses native fieldset/legend for fields in one group; when the group is unavailable, inputs and selects follow form semantics together.",
  covers: ["Fieldset", "Field", "fieldset", "disabled"],
  render: () => (
    <Measure width="narrow">
      <form>
        <Stack gap="panel">
          <Fieldset>
            <FieldsetLegend>Project notifications</FieldsetLegend>
            <FieldsetDescription id="notification-help">
              Choose how to receive alerts when work completes.
            </FieldsetDescription>
            <FieldsetContent>
              <Field>
                <FieldLabel>Delivery address</FieldLabel>
                <FieldControl>
                  <Input id="notification-email" type="email" placeholder="you@example.com" />
                </FieldControl>
              </Field>
              <Field>
                <FieldLabel>Alert frequency</FieldLabel>
                <FieldControl>
                  <NativeSelect id="notification-frequency">
                    <NativeSelectOption value="only-when-attention-is-needed">
                      Only when attention is needed
                    </NativeSelectOption>
                    <NativeSelectOption value="every-time-work-completes">
                      Every time work completes
                    </NativeSelectOption>
                  </NativeSelect>
                </FieldControl>
              </Field>
            </FieldsetContent>
          </Fieldset>
          <Separator />
          <Fieldset disabled>
            <FieldsetLegend>Organization-managed settings</FieldsetLegend>
            <FieldsetDescription>
              The organization manages this group; it cannot be changed now.
            </FieldsetDescription>
            <FieldsetContent>
              <Field>
                <FieldLabel>Organization name</FieldLabel>
                <FieldControl>
                  <Input id="managed-name" defaultValue="Meowland" />
                </FieldControl>
              </Field>
              <Field>
                <FieldLabel>Visibility</FieldLabel>
                <FieldControl>
                  <NativeSelect id="managed-visibility">
                    <NativeSelectOption value="project-members-only">
                      Project members only
                    </NativeSelectOption>
                  </NativeSelect>
                </FieldControl>
              </Field>
            </FieldsetContent>
          </Fieldset>
        </Stack>
      </form>
    </Measure>
  ),
});
export const MediaRatio = defineStory({
  id: "aspect-ratio",
  title: "Aspect Ratio · Landscape and square",
  group: "Pages and layout",
  groupOrder: 10,
  component: "AspectRatio",
  variant: "Fit to container",
  description:
    "The ratio controls the media placeholder and images choose their own cropping; the width follows the parent container.",
  render: () => (
    <Measure>
      <Stack gap="panel">
        {[16 / 9, 1].map((ratio) => (
          <AspectRatio ratio={ratio} style={{ maxWidth: ratio === 1 ? "240px" : "100%" }}>
            <div
              style={{
                width: "100%",
                height: "100%",
                display: "grid",
                placeItems: "center",
                background: `${uiTokens.surface.fill}`,
                borderRadius: `${uiTokens.radius.lg}`,
                color: `${uiTokens.ink.secondary}`,
              }}
            >
              {ratio === 1 ? "1 : 1 · Project cover" : "16 : 9 · Demo preview"}
            </div>
          </AspectRatio>
        ))}
      </Stack>
    </Measure>
  ),
});
export const Separators = defineStory({
  id: "separator",
  title: "Separator · Content and tool groups",
  group: "Pages and layout",
  groupOrder: 10,
  component: "Separator",
  variant: "Horizontal and vertical",
  description: "A separator expresses a content boundary and adds no focusable action by default.",
  render: () => (
    <Specimens>
      <Specimen label="Between content groups" width="narrow">
        <Stack gap="group">
          <Text>
            <strong>Work record</strong>
          </Text>
          <Text variant="secondary">Changes and follow-up actions are grouped separately.</Text>
        </Stack>
        <Separator />
        <Text variant="secondary">Follow-up actions start below the rule.</Text>
      </Specimen>
      <Specimen label="Between tools" align="start">
        <Inline gap="group" align="center" wrap={false}>
          <Button variant="quiet">View changes</Button>
          <Separator orientation="vertical" style={{ height: "20px" }} />
          <Button variant="quiet">Copy link</Button>
        </Inline>
      </Specimen>
    </Specimens>
  ),
});
export const Tooltips = defineStory({
  id: "tooltip",
  title: "Tooltip · Hover and keyboard focus",
  group: "Overlays and disclosure",
  groupOrder: 50,
  component: "Tooltip",
  variant: "Description and dismissal",
  description:
    "Hovering briefly adds a description and keyboard focus shows it immediately; Escape closes it and keeps focus. Necessary information always stays on the page.",
  render: () => (
    <Measure width="narrow">
      <Stack gap="panel" align="start">
        <p>The standalone preview keeps the current work page.</p>
        <Tooltip id="preview-help">
          <TooltipTrigger
            render={(props) => (
              <Button {...props} variant="outline">
                Standalone preview
              </Button>
            )}
          />
          <TooltipContent>
            View the current component in a standalone window to compare different sizes.
          </TooltipContent>
        </Tooltip>
        <Input aria-label="Next item" placeholder="Tabbing here closes the tooltip" />
      </Stack>
    </Measure>
  ),
});
