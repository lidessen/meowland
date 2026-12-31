import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Button,
  ItemGroup,
  Item,
  ItemContent,
  ItemDescription,
  ItemHeading,
  ItemLine,
  ItemPanel,
  ItemTags,
  ItemTitle,
  PageHeader,
  ResourceCard,
  ResourceCardActions,
  ResourceCardCopy,
  ResourceCardDescription,
  ResourceCardHead,
  ResourceCardIcon,
  ResourceCardIdentity,
  ResourceCardStatus,
  ResourceCardSubtitle,
  ResourceCardTitle,
  Stack,
  Badge,
  Status,
} from "meowtail";
import { Icon } from "meowtail/icons";
import {
  PageHeaderCopy,
  PageHeaderTitle,
  PageHeaderHeading,
  PageHeaderLeading,
  PageHeaderDescription,
  PageHeaderActions,
} from "meowtail";

export const PageStructureStory = defineStory({
  id: "page-structure",
  title: "Page Header · With cards and grouped rows",
  group: "Pages and layout",
  groupOrder: 10,
  component: "PageHeader",
  variant: "Individual component states",
  description:
    "Shows each public component's props and slots separately; does not assemble an application page.",
  render: () => (
    <Stack>
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderHeading>
            <PageHeaderLeading>
              <Icon name="folder" />
            </PageHeaderLeading>
            <PageHeaderTitle>{"Example page header"}</PageHeaderTitle>
          </PageHeaderHeading>
          <PageHeaderDescription>{"Component description slot"}</PageHeaderDescription>
        </PageHeaderCopy>
        <PageHeaderActions>
          <Button size="small">Action</Button>
        </PageHeaderActions>
      </PageHeader>
      <ResourceCard>
        <ResourceCardHead>
          <ResourceCardIcon>
            <Icon name="folder" />
          </ResourceCardIcon>
          <ResourceCardCopy>
            <ResourceCardTitle>Example resource</ResourceCardTitle>
            <ResourceCardSubtitle>Resource category</ResourceCardSubtitle>
          </ResourceCardCopy>
        </ResourceCardHead>
        <ResourceCardDescription>The caller provides the description.</ResourceCardDescription>
      </ResourceCard>
      <ResourceCard variant="muted">
        <ResourceCardHead>
          <ResourceCardCopy>
            <ResourceCardTitle>Disabled resource</ResourceCardTitle>
          </ResourceCardCopy>
        </ResourceCardHead>
        <ResourceCardDescription>Component example in the disabled state.</ResourceCardDescription>
      </ResourceCard>
      <Item tone="accent">
        <ItemLine>
          <ItemContent>
            <ItemHeading>
              <ItemTitle>{"Summary row"}</ItemTitle>
              <ItemTags>
                <Badge tone="accent">Selected</Badge>
              </ItemTags>
            </ItemHeading>
            <ItemDescription>{"Standalone item"}</ItemDescription>
          </ItemContent>
        </ItemLine>
      </Item>
      <ItemGroup>
        <Item>
          <ItemLine>
            <ItemContent>
              <ItemHeading>
                <ItemTitle>{"First item"}</ItemTitle>
              </ItemHeading>
              <ItemDescription>{"The caller provides the content"}</ItemDescription>
            </ItemContent>
          </ItemLine>
        </Item>
        <Item expanded>
          <ItemLine>
            <ItemContent>
              <ItemHeading>
                <ItemTitle>{"Expanded item"}</ItemTitle>
              </ItemHeading>
            </ItemContent>
          </ItemLine>
          <ItemPanel>
            <p>Expanded content slot</p>
          </ItemPanel>
        </Item>
      </ItemGroup>
    </Stack>
  ),
});

const longContentCopy = {
  pageTitle: "Service configuration and available capabilities in registered workspaces",
  purpose:
    "The page header, status and identity stay readable in a narrow window, and actions stay close to their object.",
  action: "View configuration",
  title: "Development workspace · Review and documentation service",
  description:
    "The name identifies the capability, the description explains its purpose, and the identity lets you check the exact instance.",
  category: "Workspace capabilities",
  status: "Enabled",
  emptyTitle: "Disabled resource",
  emptyDescription:
    "The host provides the state; the component only presents the information and available actions.",
};

export const PageStructureLongContentStory = defineStory({
  id: "page-structure-long-content",
  title: "Resource Card · Long names, identity and disabled actions",
  group: "Records and surfaces",
  groupOrder: 60,
  component: "ResourceCard",
  variant: "Narrow window and readable metadata",
  description:
    "Content pressure scenarios for the real public components; no business request is simulated.",
  covers: ["long title", "identity", "disabled action", "status label", "page title"],
  render: () => (
    <Stack>
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>{longContentCopy.pageTitle}</PageHeaderTitle>
          <PageHeaderDescription>{longContentCopy.purpose}</PageHeaderDescription>
        </PageHeaderCopy>
        <PageHeaderActions>
          <Button size="small">{longContentCopy.action}</Button>
        </PageHeaderActions>
      </PageHeader>
      <ResourceCard>
        <ResourceCardHead>
          <ResourceCardIcon>
            <Icon name="folder" />
          </ResourceCardIcon>
          <ResourceCardCopy>
            <ResourceCardTitle>{longContentCopy.title}</ResourceCardTitle>
            <ResourceCardSubtitle>{longContentCopy.category}</ResourceCardSubtitle>
          </ResourceCardCopy>
          <ResourceCardStatus>
            <Status status="success">{longContentCopy.status}</Status>
          </ResourceCardStatus>
        </ResourceCardHead>
        <ResourceCardDescription>{longContentCopy.description}</ResourceCardDescription>
        <ResourceCardActions>
          <Button size="small">{longContentCopy.action}</Button>
          <ResourceCardIdentity>workspace:development-documentation-service</ResourceCardIdentity>
        </ResourceCardActions>
      </ResourceCard>
      <ResourceCard variant="muted">
        <ResourceCardHead>
          <ResourceCardCopy>
            <ResourceCardTitle>{longContentCopy.emptyTitle}</ResourceCardTitle>
          </ResourceCardCopy>
        </ResourceCardHead>
        <ResourceCardDescription>{longContentCopy.emptyDescription}</ResourceCardDescription>
        <ResourceCardActions>
          <Button size="small" disabled>
            {longContentCopy.action}
          </Button>
        </ResourceCardActions>
      </ResourceCard>
    </Stack>
  ),
});
