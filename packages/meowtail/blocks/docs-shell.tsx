import {
  NavigationData,
  type BlockNavigationGroup as SidebarGroup,
  type BlockNavigationItem,
} from "./navigation-data";
import { h, type Child } from "meowjsx";
import type { MaybeSignal } from "meowjsx/signal";
import { render } from "meowjsx/web";
import {
  AppBar,
  Page,
  PageFrame,
  PageFrameHeader,
  PageHeader,
  PageHeaderActions,
  PageHeaderCopy,
  PageHeaderDescription,
  PageHeaderTitle,
  Section,
  SectionContent,
  SectionHeader,
  SectionTitle,
  AppBarIdentity,
  AppBarTitle,
  AppBarActions,
  Sidebar,
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
  mountRegionLayout,
} from "meowtail";

export interface DocsShellProps {
  siteTitle: Child;
  siteActions?: Child;
  navigationLabel: string;
  /** Navigation and outline groups are fixed for the mount. */
  navigation: readonly SidebarGroup[];
  activeId?: MaybeSignal<string>;
  onSelect?: (item: BlockNavigationItem) => void;
  title: Child;
  description?: Child;
  actions?: Child;
  sectionTitle?: Child;
  outlineLabel?: string;
  outline?: readonly SidebarGroup[];
  children?: Child;
}

/**
 * Documentation chrome with host-owned routing, page content and outline. The navigation sits in
 * a sidebar that opens as a drawer when the shell is narrow. The outline sits beside the content
 * when there is room, and above the content, under the page heading, when there is not.
 */
export function DocsShell(props: DocsShellProps) {
  const hasSectionTitle = props.sectionTitle != null && props.sectionTitle !== false;
  return (
    <SidebarProvider>
      <Sidebar aria-label={props.navigationLabel}>
        <NavigationData
          label={`${props.navigationLabel} pages`}
          groups={props.navigation}
          activeId={props.activeId}
          onSelect={props.onSelect}
        />
      </Sidebar>
      <SidebarInset>
        <PageFrame variant="page">
          <PageFrameHeader>
            <AppBar>
              <SidebarTrigger />
              <AppBarIdentity>
                <AppBarTitle>{props.siteTitle}</AppBarTitle>
              </AppBarIdentity>
              {props.siteActions ? <AppBarActions>{props.siteActions}</AppBarActions> : null}
            </AppBar>
          </PageFrameHeader>
          <div
            style={{ height: "100%", minHeight: 0 }}
            ref={(host: HTMLElement) => {
              // The heading and the content share the first column. The outline spans both rows
              // beside them; below the layout's minimum width the regions stack in the order
              // heading, outline, content.
              const outline = props.outline;
              const surface = mountRegionLayout(host, {
                areas: outline
                  ? [
                      ["heading", "outline"],
                      ["content", "outline"],
                    ]
                  : [["heading"], ["content"]],
                columns: outline ? ["fill", "compact"] : ["fill"],
                rows: ["content", "fill"],
                gap: "section",
                regions: {
                  heading: { compactRow: "content" },
                  ...(outline ? { outline: { compactRow: "content" } } : {}),
                  content: {},
                },
              });
              const mounts = [
                render(
                  <PageHeader>
                    <PageHeaderCopy>
                      <PageHeaderTitle>{props.title}</PageHeaderTitle>
                      <PageHeaderDescription>{props.description}</PageHeaderDescription>
                    </PageHeaderCopy>
                    <PageHeaderActions>{props.actions}</PageHeaderActions>
                  </PageHeader>,
                  surface.regions.heading!,
                ),
                render(
                  <Page width="full">
                    <Section titled={hasSectionTitle}>
                      {hasSectionTitle ? (
                        <SectionHeader>
                          <SectionTitle>{props.sectionTitle}</SectionTitle>
                        </SectionHeader>
                      ) : null}
                      <SectionContent>{props.children}</SectionContent>
                    </Section>
                  </Page>,
                  surface.regions.content!,
                ),
              ];
              if (outline)
                mounts.push(
                  render(
                    <NavigationData
                      label={props.outlineLabel ?? "On this page"}
                      groups={outline}
                    />,
                    surface.regions.outline!,
                  ),
                );
              return () => {
                for (const mount of mounts) mount.unmount();
                surface.dispose();
              };
            }}
          />
        </PageFrame>
      </SidebarInset>
    </SidebarProvider>
  );
}
