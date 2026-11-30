import { h } from "meowjsx";
import {
  AppBar,
  AppBarIdentity,
  AppBarTitle,
  SearchInput,
  TimelineItem,
  TimelineItemMarker,
  TimelineItemTitle,
} from "../../src/components";

const valid = (
  <div>
    <AppBar>
      <AppBarIdentity>
        <AppBarTitle>Workspace</AppBarTitle>
      </AppBarIdentity>
    </AppBar>
    <TimelineItem status="returned">
      <TimelineItemMarker />
      <TimelineItemTitle>Review</TimelineItemTitle>
    </TimelineItem>
    <SearchInput aria-label="Search" />
  </div>
);
// @ts-expect-error AppBar content belongs in parts.
const oldAppBar = <AppBar title="Workspace" />;
// @ts-expect-error TimelineItem text belongs in parts.
const oldTimeline = <TimelineItem title="Review" />;
// @ts-expect-error SearchInput uses native accessible-name attributes.
const oldSearch = <SearchInput label="Search" />;
void [valid, oldAppBar, oldTimeline, oldSearch];
