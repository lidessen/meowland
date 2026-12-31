import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  ActionRow,
  Button,
  Empty,
  EmptyAction,
  EmptyIllustration,
  Link,
  Page,
  PageFrame,
  SegmentedControl,
  SegmentedControlItem,
  SegmentedControlItemLabel,
  SegmentedControlLabel,
  SegmentedControlList,
  Stack,
  Text,
} from "meowtail";
import { Icon } from "meowtail/icons";

/**
 * Status pages built on Empty: a page that does not exist, a page that failed to load and a
 * workspace with nothing in it yet. The switcher exists only so one block can show all three; a
 * host renders the one that matches the route or the data.
 */
export function StatusPages() {
  const view = signal("not-found");
  const hiddenUnless = (name: string) => derived(() => view.value !== name);
  return (
    <PageFrame variant="page" scrollOwner="layout">
      <Page align="center" width="content">
        <Stack gap="panel" align="center">
          <SegmentedControl
            value={view}
            onValueChange={(next) => {
              if (next !== null) view.value = next;
            }}
          >
            <SegmentedControlLabel>Status page</SegmentedControlLabel>
            <SegmentedControlList>
              <SegmentedControlItem value="not-found">
                <SegmentedControlItemLabel>Not found</SegmentedControlItemLabel>
              </SegmentedControlItem>
              <SegmentedControlItem value="error">
                <SegmentedControlItemLabel>Error</SegmentedControlItemLabel>
              </SegmentedControlItem>
              <SegmentedControlItem value="empty">
                <SegmentedControlItemLabel>Empty workspace</SegmentedControlItemLabel>
              </SegmentedControlItem>
            </SegmentedControlList>
          </SegmentedControl>

          <div hidden={hiddenUnless("not-found")}>
            <Empty
              title="Page not found"
              copy="The page you are looking for does not exist or has moved. Check the address, or go back to your dashboard."
            >
              <EmptyIllustration>
                <Icon name="map" size={32} />
              </EmptyIllustration>
              <EmptyAction>
                <ActionRow>
                  <Button variant="solid">Back to dashboard</Button>
                  <Button variant="quiet">Contact support</Button>
                </ActionRow>
              </EmptyAction>
            </Empty>
          </div>

          <div hidden={hiddenUnless("error")}>
            <Empty
              title="Something went wrong"
              copy="We could not load this page. Try again in a moment. If it keeps happening, send support the reference below."
            >
              <EmptyIllustration>
                <Icon name="circle-alert" size={32} />
              </EmptyIllustration>
              <EmptyAction>
                <Stack gap="group" align="center">
                  <ActionRow>
                    <Button variant="solid">
                      <Icon name="refresh-cw" size={14} />
                      Try again
                    </Button>
                    <Button variant="quiet">Report a problem</Button>
                  </ActionRow>
                  <Text variant="caption">Reference 7F3A-91C2</Text>
                </Stack>
              </EmptyAction>
            </Empty>
          </div>

          <div hidden={hiddenUnless("empty")}>
            <Empty
              title="No projects yet"
              copy="Create your first project to start tracking work with your team, or import one you already have."
            >
              <EmptyIllustration>
                <Icon name="folder-open" size={32} />
              </EmptyIllustration>
              <EmptyAction>
                <ActionRow>
                  <Button variant="solid">
                    <Icon name="plus" size={14} />
                    Create project
                  </Button>
                  <Button variant="outline">Import from a file</Button>
                </ActionRow>
                <Text variant="caption">
                  New to Northwind? <Link href="#guide">Read the getting started guide</Link>
                </Text>
              </EmptyAction>
            </Empty>
          </div>
        </Stack>
      </Page>
    </PageFrame>
  );
}
