import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Button,
  DescriptionItem,
  DescriptionItemTerm,
  DescriptionList,
  Inline,
  Input,
  LayoutItem,
  Stack,
} from "meowtail";
import { Measure } from "./specimen";

const copy = {
  purpose:
    "Labels and values in one group share a natural column; when local space is tight they stack vertically, and values can still combine reading and actions.",
  version: "Version",
  versionValue: "2026.10.15",
  identity: "Full working directory reference identity",
  identityValue: "workspace:development-documentation-service-with-a-long-unbroken-identity",
  action: "Check reference",
  draft: "Note draft",
  narrow: "Narrow region in the same viewport",
};

export const DescriptionListStory = defineStory({
  id: "description-list-composition",
  title: "Description List · Natural label column and local composition",
  group: "Records and surfaces",
  groupOrder: 60,
  component: "DescriptionList",
  description:
    "Shows only the public information layout; labels, long identity and actions are fixed examples and read no business data.",
  covers: [
    "native description list",
    "shared label column",
    "local container width",
    "long value",
    "nested layout",
    "draft continuity",
  ],
  render: () => (
    <Measure width="content">
      <Stack gap="panel">
        <span>{copy.purpose}</span>
        <DescriptionList aria-label="Work information" data-description-wide>
          <DescriptionItem>
            <DescriptionItemTerm>{copy.version}</DescriptionItemTerm>
            {copy.versionValue}
          </DescriptionItem>
          <DescriptionItem>
            <DescriptionItemTerm>{copy.identity}</DescriptionItemTerm>
            <Inline wrap={false} gap="group" align="start">
              <LayoutItem grow>
                <code>{copy.identityValue}</code>
              </LayoutItem>
              <LayoutItem shrink={false}>
                <Button variant="outline" size="small">
                  {copy.action}
                </Button>
              </LayoutItem>
            </Inline>
          </DescriptionItem>
          <DescriptionItem>
            <DescriptionItemTerm>
              <label htmlFor="description-draft">{copy.draft}</label>
            </DescriptionItemTerm>
            <Input id="description-draft" placeholder="Type to adjust the local width" />
          </DescriptionItem>
        </DescriptionList>
        <div style={{ width: "100%", maxWidth: "20rem" }} data-description-narrow>
          <Stack gap="group">
            <strong>{copy.narrow}</strong>
            <DescriptionList aria-label="Narrow region information">
              <DescriptionItem>
                <DescriptionItemTerm>{copy.version}</DescriptionItemTerm>
                {copy.versionValue}
              </DescriptionItem>
              <DescriptionItem>
                <DescriptionItemTerm>{copy.identity}</DescriptionItemTerm>
                <code>{copy.identityValue}</code>
              </DescriptionItem>
            </DescriptionList>
          </Stack>
        </div>
      </Stack>
    </Measure>
  ),
});
