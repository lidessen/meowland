import {
  NavigationData,
  type BlockNavigationGroup as SidebarGroup,
  type BlockNavigationItem,
} from "./navigation-data";
import { h, type Child } from "meowjsx";
import type { MaybeSignal } from "meowjsx/signal";
import {
  AppBar,
  Grid,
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

/** Documentation chrome with host-owned routing, page content and outline. */
export function DocsShell(props: DocsShellProps) {
  const hasSectionTitle = props.sectionTitle != null && props.sectionTitle !== false;
  return (
    <PageFrame variant="page">
      <PageFrameHeader>
        <AppBar>
          <AppBarIdentity>
            <AppBarTitle>{props.siteTitle}</AppBarTitle>
          </AppBarIdentity>
          {props.siteActions ? <AppBarActions>{props.siteActions}</AppBarActions> : null}
        </AppBar>
      </PageFrameHeader>
      <Grid minColumnWidth="compact">
        <NavigationData
          label={props.navigationLabel}
          groups={props.navigation}
          activeId={props.activeId}
          onSelect={props.onSelect}
        />
        <main>
          <Page>
            <PageHeader>
              <PageHeaderCopy>
                <PageHeaderTitle>{props.title}</PageHeaderTitle>
                <PageHeaderDescription>{props.description}</PageHeaderDescription>
              </PageHeaderCopy>
              <PageHeaderActions>{props.actions}</PageHeaderActions>
            </PageHeader>
            <Section titled={hasSectionTitle}>
              {hasSectionTitle ? (
                <SectionHeader>
                  <SectionTitle>{props.sectionTitle}</SectionTitle>
                </SectionHeader>
              ) : null}
              <SectionContent>{props.children}</SectionContent>
            </Section>
          </Page>
        </main>
        {props.outline ? (
          <NavigationData label={props.outlineLabel ?? "On this page"} groups={props.outline} />
        ) : null}
      </Grid>
    </PageFrame>
  );
}
