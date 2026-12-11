export interface Todo {
  id: number;
  title: string;
  notes: string;
  completed: boolean;
}

export type TodoFilter = "all" | "pending" | "completed";

export function filterTodos(todos: readonly Todo[], filter: TodoFilter): readonly Todo[] {
  return filter === "all"
    ? todos
    : todos.filter((todo) => todo.completed === (filter === "completed"));
}

export function adjacentTodo(todos: readonly Todo[], id: number): Todo | undefined {
  const index = todos.findIndex((todo) => todo.id === id);
  return index < 0 ? undefined : (todos[index + 1] ?? todos[index - 1]);
}

export function readTodoDraft(data: FormData): Pick<Todo, "title" | "notes"> | undefined {
  const title = String(data.get("title") ?? "").trim();
  if (!title) return undefined;
  return { title, notes: String(data.get("notes") ?? "").trim() };
}
