import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { Calendar } from "meowtail";
import { Measure } from "./specimen";

const events: Record<string, readonly string[]> = {
  "2024-02-29": ["Planning review", "Launch rehearsal"],
  "2024-03-02": ["Release briefing"],
};

export const CalendarStory = defineStory({
  id: "calendar",
  title: "Calendar · Release schedule",
  group: "Forms and selection",
  groupOrder: 40,
  component: "Calendar",
  description: "Pick a date to read its release events below the grid. March 1 is unavailable.",
  covers: ["Calendar", "single selection", "keyboard", "event summaries", "event details"],
  render: () => {
    const selected = signal<string | null>("2024-02-28");
    return (
      <Measure width="content">
        <Calendar
          today="2024-02-29"
          weekStartsOn={1}
          value={selected}
          onValueChange={(date, details) => {
            if (!details.canceled) selected.value = date;
          }}
          isDateDisabled={(date) => date === "2024-03-01"}
          renderDaySummary={(date) => {
            const count = events[date]?.length;
            return count ? `${count} ${count === 1 ? "event" : "events"}` : null;
          }}
        >
          <section aria-labelledby="release-events-title">
            <h3 id="release-events-title">Release events</h3>
            <p aria-live="polite">
              {derived(() => {
                const items = selected.value && events[selected.value];
                return items ? items.join(", ") : "No events for the selected date.";
              })}
            </p>
            <details>
              <summary>Release schedule notes</summary>
              <p>All review and rehearsal notes are shared at the release briefing.</p>
            </details>
          </section>
        </Calendar>
      </Measure>
    );
  },
});

export const CalendarBookingStory = defineStory({
  id: "calendar-booking",
  title: "Calendar · Studio booking",
  group: "Forms and selection",
  groupOrder: 40,
  component: "Calendar",
  description:
    "Choose one available date. The calendar keeps the selection and starts the week on Sunday.",
  covers: ["Calendar", "uncontrolled selection", "disabled dates"],
  render: () => (
    <Measure width="content">
      <Calendar
        today="2024-06-05"
        defaultValue="2024-06-07"
        isDateDisabled={(date) => date < "2024-06-05"}
      />
    </Measure>
  ),
});
