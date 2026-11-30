import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Breadcrumb,
  BreadcrumbList,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbCurrent,
  BreadcrumbSeparator,
  Section,
  SectionContent,
  SectionHeader,
  SectionTitle,
  Stack,
} from "meowtail";
export const Breadcrumbs = defineStory({
  id: "breadcrumb",
  title: "Breadcrumb · Current location",
  group: "Navigation",
  groupOrder: 20,
  component: "Breadcrumb",
  variant: "Long path wrapping",
  description:
    "Earlier levels keep their links and the last item marks the current location; narrow screens may wrap long paths. These links jump to the example levels on this page.",
  covers: ["Breadcrumb", "navigation", "long-label"],
  render: () => (
    <Stack gap="panel">
      <Breadcrumb>
        <BreadcrumbList>
          <BreadcrumbItem>
            <BreadcrumbLink render={(props) => <a {...props} href="#breadcrumb-workspace" />}>
              Workspace
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbLink render={(props) => <a {...props} href="#breadcrumb-project" />}>
              Website redesign
            </BreadcrumbLink>
          </BreadcrumbItem>
          <BreadcrumbItem>
            <BreadcrumbSeparator />
            <BreadcrumbCurrent>Stage one component and interaction design notes</BreadcrumbCurrent>
          </BreadcrumbItem>
        </BreadcrumbList>
      </Breadcrumb>
      <Section titled id="breadcrumb-workspace">
        <SectionHeader>
          <SectionTitle>{"Workspace"}</SectionTitle>
        </SectionHeader>
        <SectionContent>
          <p id="breadcrumb-project">Website redesign · Stage one</p>
        </SectionContent>
      </Section>
    </Stack>
  ),
});
