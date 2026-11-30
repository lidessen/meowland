import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Entry,
  EntryTitle,
  EntryDescription,
  EntryEyebrow,
  EntryLink,
  EntryMeta,
  EntryList,
} from "meowtail";
import { Specimen, Specimens } from "./specimen";

export const EntryListStory = defineStory({
  id: "entry-list",
  title: "Entry List · Linked document summaries",
  component: "EntryList",
  group: "Records and surfaces",
  groupOrder: 60,
  description:
    "Entries collect document summaries on the surrounding surface, with optional links and facts.",
  covers: ["EntryList", "Entry", "linked title", "description", "metadata"],
  render: () => (
    <Specimens>
      <Specimen label="Release notes" width="content">
        <EntryList>
          <Entry>
            <EntryEyebrow>{"November 2026"}</EntryEyebrow>
            <EntryTitle>
              <EntryLink render={(part) => <a {...part} href="#reading" />}>
                {"A clearer reading experience"}
              </EntryLink>
            </EntryTitle>
            <EntryDescription>
              {
                "A longer introduction explains how the new reading layout keeps navigation and content together across different screen sizes."
              }
            </EntryDescription>
            <EntryMeta>{"Release notes · 4 min read"}</EntryMeta>
          </Entry>
          <Entry>
            <EntryEyebrow>{"October 2026"}</EntryEyebrow>
            <EntryTitle>
              <EntryLink render={(part) => <a {...part} href="#improvements" />}>
                {"Small improvements"}
              </EntryLink>
            </EntryTitle>
            <EntryDescription>
              {"Updates to keyboard navigation and status messages."}
            </EntryDescription>
            <EntryMeta>{"2 min read"}</EntryMeta>
          </Entry>
          <Entry>
            <EntryTitle>{"Upcoming notes"}</EntryTitle>
            <EntryDescription>{"A summary without a destination yet."}</EntryDescription>
          </Entry>
        </EntryList>
      </Specimen>
      <Specimen label="Empty list">
        <EntryList aria-label="No release notes" />
      </Specimen>
    </Specimens>
  ),
});
