import { h } from "meowjsx/runtime";
import { defineStory } from "meowbook";
import { Disclosure, DisclosureSummary } from "meowtail";
import { Note } from "./specimen";

export const DisclosureStory = defineStory({
  id: "disclosure",
  title: "Disclosure · Preserving reading context",
  group: "Overlays and disclosure",
  groupOrder: 50,
  component: "Disclosure",
  variant: "Reading context",
  description:
    "Expands only the supplementary information you need. Native keyboard operation, initial expansion, and nested regions do not interfere with each other.",
  covers: ["Disclosure open/onToggle", "Disclosure host slots", "native keyboard", "long content"],
  render: () => (
    <div className="workshop-composition" data-disclosure-example>
      <header className="workshop-composition-header">
        <h2>Component review record</h2>
        <p>Main conclusions stay visible; execution details expand when needed.</p>
      </header>
      <div className="workshop-section">
        <Disclosure
          data-disclosure="execution"
          onToggle={(event) => {
            const details = event.currentTarget as HTMLDetailsElement;
            const status = details
              .closest("[data-disclosure-example]")
              ?.querySelector("[data-disclosure-status]");
            if (status)
              status.textContent = details.open
                ? "Execution details expanded"
                : "Execution details collapsed";
          }}
        >
          <DisclosureSummary>View execution details</DisclosureSummary>
          <div className="workshop-disclosure-detail">
            <p>Checked messages, attachments, and tool results. Review file:</p>
            <code className="workshop-disclosure-path">
              packages/meowtail/stories/review-of-component-typography-and-interaction-states.tsx
            </code>
            <Disclosure data-disclosure="nested">
              <DisclosureSummary>View review scope</DisclosureSummary>
              <p>
                Covers text hierarchy, keyboard focus, and content wrapping on desktop and narrow
                screens.
              </p>
            </Disclosure>
          </div>
        </Disclosure>
        <Disclosure
          open
          data-disclosure="open"
          className="review-note"
          contentClassName="review-note-body"
        >
          <DisclosureSummary className="review-note-heading">
            Limitations to confirm
          </DisclosureSummary>
          <p>
            Component verification does not mean a real service is connected. Integration acceptance
            needs a separate check of data sources and failure recovery.
          </p>
        </Disclosure>
      </div>
      <Note data-disclosure-status role="status">
        Execution details collapsed
      </Note>
    </div>
  ),
});
