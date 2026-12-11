import { expect, test } from "bun:test";
import { adjacentTodo, filterTodos, readTodoDraft } from "../../stories/todo-model";

const first = { id: 1, title: "Review notes", notes: "", completed: false };
const second = { id: 2, title: "Review notes", notes: "", completed: true };

test("filters by completion without conflating tasks with the same title", () => {
  const todos = [first, second];
  expect(filterTodos(todos, "all")).toEqual(todos);
  expect(filterTodos(todos, "pending")).toEqual([first]);
  expect(filterTodos(todos, "completed")).toEqual([second]);
});

test("chooses the next visible task, then the previous task, by ID", () => {
  expect(adjacentTodo([first, second], first.id)).toBe(second);
  expect(adjacentTodo([first, second], second.id)).toBe(first);
  expect(adjacentTodo([first], first.id)).toBeUndefined();
  expect(adjacentTodo([first], second.id)).toBeUndefined();
});

test("rejects blank titles and trims submitted task text", () => {
  const data = new FormData();
  data.set("title", "   ");
  expect(readTodoDraft(data)).toBeUndefined();
  data.set("title", "  Review notes  ");
  expect(readTodoDraft(data)).toEqual({ title: "Review notes", notes: "" });
  data.set("notes", "  Send comments by Friday.  ");
  expect(readTodoDraft(data)).toEqual({
    title: "Review notes",
    notes: "Send comments by Friday.",
  });
});
