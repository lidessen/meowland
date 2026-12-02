import { h } from "meowjsx/runtime";
import { defineStory } from "meowbook";
import { Collapsible, CollapsibleSummary } from "meowtail";
import { Note } from "./specimen";

export const CollapsibleStory = defineStory({
  id: "disclosure",
  title: "Collapsible · Preserving reading context",
  group: "Overlays and disclosure",
  groupOrder: 50,
  component: "Collapsible",
  variant: "Reading context",
  description:
    "Expands only the supplementary information you need. Native keyboard operation, initial expansion, and nested regions do not interfere with each other.",
  covers: [
    "Collapsible open/onToggle",
    "Collapsible host slots",
    "native keyboard",
    "long content",
  ],
  render: () => (
    <div className="workshop-composition" data-disclosure-example>
      <header className="workshop-composition-header">
        <h2>Component review record</h2>
        <p>Main conclusions stay visible; execution details expand when needed.</p>
      </header>
      <div className="workshop-section">
        <Collapsible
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
          <CollapsibleSummary>View execution details</CollapsibleSummary>
          <div className="workshop-disclosure-detail">
            <p>Checked messages, attachments, and tool results. Review file:</p>
            <code className="workshop-disclosure-path">
              packages/meowtail/stories/review-of-component-typography-and-interaction-states.tsx
            </code>
            <Collapsible data-disclosure="nested">
              <CollapsibleSummary>View review scope</CollapsibleSummary>
              <p>
                Covers text hierarchy, keyboard focus, and content wrapping on desktop and narrow
                screens.
              </p>
            </Collapsible>
          </div>
        </Collapsible>
        <Collapsible
          open
          data-disclosure="open"
          className="review-note"
          contentClassName="review-note-body"
        >
          <CollapsibleSummary className="review-note-heading">
            Limitations to confirm
          </CollapsibleSummary>
          <p>
            Component verification does not mean a real service is connected. Integration acceptance
            needs a separate check of data sources and failure recovery.
          </p>
        </Collapsible>
      </div>
      <Note data-disclosure-status role="status">
        Execution details collapsed
      </Note>
    </div>
  ),
});
