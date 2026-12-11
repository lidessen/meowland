import { h, keyed } from "meowjsx";
import { derived, mapSignal, signal } from "meowjsx/signal";
import { defineStory } from "meowbook";
import {
  Alert,
  AlertDescription,
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogTitle,
  Button,
  Checkbox,
  CheckboxInput,
  CheckboxLabel,
  DialogFooter,
  DialogPanel,
  Empty,
  Field,
  FieldControl,
  FieldLabel,
  Form,
  FormActions,
  Input,
  Item,
  ItemActions,
  ItemContent,
  ItemDescription,
  ItemGroup,
  ItemLine,
  ItemPanel,
  NativeSelect,
  NativeSelectOption,
  Textarea,
  createAlertDialogController,
} from "meowtail";
import { adjacentTodo, filterTodos, readTodoDraft, type Todo, type TodoFilter } from "./todo-model";

export const TodoStory = defineStory({
  id: "todo",
  title: "Todo · Task list",
  group: "Composition examples",
  groupOrder: 110,
  description:
    "Add, edit, complete, filter, and delete tasks. Changes last for this preview session.",
  covers: [
    "task forms",
    "keyed rows",
    "task filters",
    "empty states",
    "delete confirmation",
    "focus return",
  ],
  render: () => {
    const tasks = signal<readonly Todo[]>([]);
    const filter = signal<TodoFilter>("all");
    const visible = derived(() => filterTodos(tasks.value, filter.value));
    const editing = signal<number | null>(null);
    const deleteTitle = signal("");
    const receipt = signal("Changes last for this preview session.");
    const addTitle = signal("");
    const addError = signal<string | undefined>(undefined);
    const confirmation = createAlertDialogController();
    const editButtons = new Map<number, HTMLButtonElement>();
    let addInput: HTMLInputElement | undefined;
    let filterControl: HTMLSelectElement | undefined;
    let nextId = 1;

    function changeTask(task: Todo) {
      tasks.value = tasks.value.map((item) => (item.id === task.id ? task : item));
    }

    function focusRemainingRow(neighbor: Todo | undefined) {
      const target =
        neighbor && neighbor.id !== editing.value ? editButtons.get(neighbor.id) : undefined;
      (target ?? filterControl)?.focus();
    }

    async function confirmRemoval(task: Todo, trigger: HTMLButtonElement) {
      deleteTitle.value = task.title;
      const result = await confirmation.open({ anchor: trigger });
      if (result.returnValue !== "delete") return;
      const neighbor = adjacentTodo(visible.value, task.id);
      tasks.value = tasks.value.filter((item) => item.id !== task.id);
      if (editing.value === task.id) editing.value = null;
      receipt.value = `Deleted “${task.title}”.`;
      focusRemainingRow(neighbor);
    }

    return (
      <section className="workshop-stack workshop-constrained" aria-label="Todo list">
        <h2>Tasks</h2>
        <Form
          aria-label="Add task"
          labels={{ submit: "Add task" }}
          error={addError}
          onSubmit={(data) => {
            const draft = readTodoDraft(data);
            if (!draft) {
              addError.value = "Enter a task title.";
              addInput?.focus();
              return;
            }
            addError.value = undefined;
            tasks.value = [...tasks.value, { id: nextId++, ...draft, completed: false }];
            filter.value = "all";
            addTitle.value = "";
            receipt.value = `Added “${draft.title}”.`;
            addInput?.focus();
          }}
        >
          <Field>
            <FieldLabel>New task title</FieldLabel>
            <FieldControl>
              <Input
                name="title"
                value={addTitle}
                onValueChange={(value) => {
                  addTitle.value = value;
                }}
                required
                ref={(element: HTMLInputElement) => {
                  addInput = element;
                }}
              />
            </FieldControl>
          </Field>
          <FormActions />
        </Form>

        <Field>
          <FieldLabel>Show tasks</FieldLabel>
          <FieldControl>
            <NativeSelect
              ref={(element: HTMLSelectElement) => {
                filterControl = element;
              }}
              value={filter}
              onValueChange={(value) => {
                if (value === "all" || value === "pending" || value === "completed") {
                  filter.value = value;
                  if (!visible.value.some((task) => task.id === editing.value))
                    editing.value = null;
                  filterControl?.focus();
                }
              }}
            >
              <NativeSelectOption value="all">All</NativeSelectOption>
              <NativeSelectOption value="pending">Pending</NativeSelectOption>
              <NativeSelectOption value="completed">Completed</NativeSelectOption>
            </NativeSelect>
          </FieldControl>
        </Field>

        <section aria-label="Task results">
          <div aria-live="polite" aria-atomic="true">
            <Empty
              hidden={mapSignal(tasks, (items) => items.length > 0)}
              title="No tasks yet"
              copy="Add a task to get started."
            />
            <Empty
              hidden={derived(() => !tasks.value.length || visible.value.length > 0)}
              title="No tasks match this filter"
              copy="Choose another filter to see more tasks."
            />
          </div>

          <ItemGroup aria-label="Tasks" hidden={mapSignal(visible, (items) => !items.length)}>
            {keyed(
              visible,
              (task) => task.id,
              (entry) => {
                const { id } = entry.value;
                const rowEditing = mapSignal(editing, (current) => current === id);
                const title = mapSignal(entry, (task) => task.title);
                const notes = mapSignal(entry, (task) => task.notes);
                const finishEditing = () => {
                  editing.value = null;
                  queueMicrotask(() => editButtons.get(id)?.focus());
                };

                return (
                  <Item expanded={rowEditing}>
                    <ItemLine hidden={rowEditing}>
                      <ItemContent>
                        <Checkbox
                          checked={mapSignal(entry, (task) => task.completed)}
                          onCheckedChange={(checked) => {
                            const task = entry.value;
                            const neighbor = adjacentTodo(visible.value, id);
                            changeTask({ ...task, completed: checked === true });
                            receipt.value = checked
                              ? `Completed “${task.title}”.`
                              : `Reopened “${task.title}”.`;
                            if (!visible.value.some((item) => item.id === id))
                              queueMicrotask(() => focusRemainingRow(neighbor));
                          }}
                        >
                          <CheckboxInput />
                          <CheckboxLabel>{title}</CheckboxLabel>
                        </Checkbox>
                        <ItemDescription hidden={mapSignal(notes, (text) => !text)}>
                          {notes}
                        </ItemDescription>
                      </ItemContent>
                      <ItemActions>
                        <Button
                          variant="quiet"
                          aria-label={mapSignal(title, (text) => `Edit ${text}`)}
                          ref={(element: HTMLButtonElement) => {
                            editButtons.set(id, element);
                            return () => {
                              editButtons.delete(id);
                            };
                          }}
                          onClick={() => {
                            editing.value = id;
                          }}
                        >
                          Edit
                        </Button>
                        <Button
                          variant="quiet"
                          tone="danger"
                          aria-label={mapSignal(title, (text) => `Delete ${text}`)}
                          onClick={(event: MouseEvent) => {
                            void confirmRemoval(
                              entry.value,
                              event.currentTarget as HTMLButtonElement,
                            );
                          }}
                        >
                          Delete
                        </Button>
                      </ItemActions>
                    </ItemLine>
                    {keyed(
                      mapSignal(rowEditing, (open) => (open ? [id] : [])),
                      (key) => key,
                      () => {
                        const draft = entry.value;
                        const editError = signal<string | undefined>(undefined);
                        let editInput: HTMLInputElement | undefined;
                        return (
                          <ItemPanel>
                            <Form
                              aria-label={`Edit ${draft.title}`}
                              labels={{ submit: "Save task" }}
                              error={editError}
                              onCancel={finishEditing}
                              onSubmit={(data) => {
                                const next = readTodoDraft(data);
                                if (!next) {
                                  editError.value = "Enter a task title.";
                                  editInput?.focus();
                                  return;
                                }
                                changeTask({ ...entry.value, ...next });
                                receipt.value = `Saved “${next.title}”.`;
                                finishEditing();
                              }}
                            >
                              <Field>
                                <FieldLabel>Task title</FieldLabel>
                                <FieldControl>
                                  <Input
                                    name="title"
                                    required
                                    defaultValue={draft.title}
                                    ref={(element: HTMLInputElement) => {
                                      editInput = element;
                                      queueMicrotask(() => {
                                        if (element.isConnected) element.focus();
                                      });
                                    }}
                                  />
                                </FieldControl>
                              </Field>
                              <Field>
                                <FieldLabel>Task notes</FieldLabel>
                                <FieldControl>
                                  <Textarea name="notes" rows={3} defaultValue={draft.notes} />
                                </FieldControl>
                              </Field>
                              <FormActions />
                            </Form>
                          </ItemPanel>
                        );
                      },
                    )}
                  </Item>
                );
              },
            )}
          </ItemGroup>
        </section>

        <Alert tone="neutral" layout="bar" marker="none">
          <AlertDescription>{receipt}</AlertDescription>
        </Alert>

        <AlertDialog controller={confirmation}>
          <AlertDialogContent>
            <DialogPanel>
              <AlertDialogTitle>Delete task?</AlertDialogTitle>
              <AlertDialogDescription>
                “{deleteTitle}” will be removed from the list.
              </AlertDialogDescription>
              <DialogFooter>
                <AlertDialogCancel render={(props) => <Button {...props} variant="quiet" />} />
                <AlertDialogAction value="delete" tone="danger">
                  Delete task
                </AlertDialogAction>
              </DialogFooter>
            </DialogPanel>
          </AlertDialogContent>
        </AlertDialog>
      </section>
    );
  },
});
