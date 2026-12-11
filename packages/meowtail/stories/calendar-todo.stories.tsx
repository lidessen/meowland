import { h, keyed } from "meowjsx";
import { mapSignal, signal, type WritableSignal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import { Calendar, Stack } from "meowtail";
import { Measure } from "./specimen";
import type { Todo } from "./todo-model";
import { TodoList } from "./todo.stories";

const initialDate = "2024-02-28";
const eventsByDate: Readonly<Record<string, readonly string[]>> = {
  "2024-02-28": ["Sprint planning"],
  "2024-02-29": ["Design review"],
};

export const CalendarTodoStory = defineStory({
  id: "calendar-todo",
  title: "Calendar + Todo · Daily planner",
  group: "Composition examples",
  groupOrder: 110,
  description: "Choose a date to see its events and manage its tasks for this preview session.",
  covers: ["Calendar", "keyboard selection", "date-scoped tasks", "task filters", "empty dates"],
  render: () => {
    const selectedDate = signal(initialDate);
    const tasksByDate = new Map<string, WritableSignal<readonly Todo[]>>([
      [
        initialDate,
        signal<readonly Todo[]>([
          { id: 1, title: "Send the sprint agenda", notes: "", completed: false },
        ]),
      ],
    ]);

    function tasksForDate(date: string): WritableSignal<readonly Todo[]> {
      const existing = tasksByDate.get(date);
      if (existing) return existing;
      const tasks = signal<readonly Todo[]>([]);
      tasksByDate.set(date, tasks);
      return tasks;
    }

    return (
      <Measure width="content">
        <Stack gap="panel">
          <Calendar
            today="2024-02-29"
            weekStartsOn={1}
            value={selectedDate}
            onValueChange={(date, details) => {
              if (date !== null && !details.canceled) selectedDate.value = date;
            }}
            renderDaySummary={(date) => {
              const count = eventsByDate[date]?.length;
              return count ? `${count} ${count === 1 ? "event" : "events"}` : null;
            }}
          />
          <Stack
            gap="section"
            render={(props) => <section {...props} />}
            aria-label="Selected date"
          >
            <h2 aria-live="polite">
              <time dateTime={selectedDate}>{selectedDate}</time>
            </h2>
            {keyed(
              mapSignal(selectedDate, (date) => [date]),
              (date) => date,
              (entry) => {
                const date = entry.value;
                const events = eventsByDate[date] ?? [];
                return (
                  <Stack gap="section">
                    <section aria-label="Events">
                      <h3>Events</h3>
                      {events.length ? (
                        <ul>
                          {events.map((event) => (
                            <li>{event}</li>
                          ))}
                        </ul>
                      ) : (
                        <p>No events for this date.</p>
                      )}
                    </section>
                    <TodoList tasks={tasksForDate(date)} emptyTitle="No tasks for this date" />
                  </Stack>
                );
              },
            )}
          </Stack>
        </Stack>
      </Measure>
    );
  },
});
