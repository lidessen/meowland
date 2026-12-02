import { createContext, h, keyed, useContext, type Child, type Context } from "meowjsx";
// Fragment is required by the classic JSX transform.
// eslint-disable-next-line no-unused-vars
import { Fragment } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal, type Signal } from "meowjsx/signal";
import { createListbox, uniqueListboxItems } from "../behaviors";
import { shortcutLayerPriority } from "../internal/popup";
import { registerElementShortcut } from "../internal/shortcuts";
import { createAnnouncements } from "../internal/announcer";
import { dialogAgentOwner } from "../internal/dialog-agent";
import { projectDialogPart } from "../internal/dialog-preset";
import { Icon, type IconName } from "../icons/icon";
import {
  createChangeDetails,
  type ActionChangeReason,
  type ChangeDetails,
} from "../shared/change-details";
import { elementByIdInRoot } from "../shared/dom-root";
import { elementId } from "../shared/element-id";
import {
  Dialog,
  DialogContent,
  DialogTrigger,
  createDialogController,
  type DialogController,
  type DialogContentProps,
  type DialogPartProps,
  type DialogLabels,
  type DialogProps,
} from "./dialog";
import { Kbd } from "./kbd";

export interface CommandPaletteItem {
  /** Unique across the list; duplicate ids are not executable. */
  id: string;
  label: string;
  group?: string;
  keywords?: readonly string[];
  /** A chord available while this item is visible in the open palette. */
  shortcut?: string;
  icon?: IconName;
  disabled?: boolean;
}
export interface CommandPaletteLabels extends DialogLabels {
  dialog?: string;
  search?: string;
  placeholder?: string;
  empty?: string;
  results?: (count: number) => string;
  actionError?: string;
}
export type CommandPaletteController = DialogController;
export function createCommandPaletteController(): CommandPaletteController {
  return createDialogController();
}
export interface CommandPaletteProps extends DialogProps {
  modal?: never;
  items: MaybeSignal<readonly CommandPaletteItem[]>;
  onRun: (id: string, details: ChangeDetails<ActionChangeReason>) => void | Promise<void>;
  labels?: MaybeSignal<CommandPaletteLabels>;
  commands?: never;
  label?: never;
  searchLabel?: never;
  placeholder?: never;
  emptyMessage?: never;
  resultsMessage?: never;
}
interface CommandGroup {
  key: string;
  name: string | undefined;
  commands: readonly CommandPaletteItem[];
}
function groupCommands(commands: readonly CommandPaletteItem[]): CommandGroup[] {
  const groups = new Map<string, CommandGroup & { commands: CommandPaletteItem[] }>();
  for (const command of commands) {
    const key = command.group === undefined ? "" : `group:${command.group}`;
    let group = groups.get(key);
    if (!group) groups.set(key, (group = { key, name: command.group, commands: [] }));
    group.commands.push(command);
  }
  return [...groups.values()];
}
/** Every query term must appear in the label, the group or a keyword. */
export function commandMatches(command: CommandPaletteItem, query: string): boolean {
  const text = [command.label, command.group ?? "", ...(command.keywords ?? [])]
    .join(" ")
    .toLocaleLowerCase();
  return query
    .toLocaleLowerCase()
    .split(/\s+/)
    .filter(Boolean)
    .every((term) => text.includes(term));
}
interface PaletteScope {
  parts: Context<typeof CommandPalette>["parts"];
  state?: Signal<boolean>;
  input: HTMLInputElement | null;
  query: ReturnType<typeof signal<string>>;
  pending: ReturnType<typeof signal<boolean>>;
  labels: Signal<CommandPaletteLabels>;
  attachAnnouncer(element: HTMLElement): () => void;
  body(): Child;
}
const paletteContext = createContext<PaletteScope | undefined>(undefined);
function usePalette(): PaletteScope {
  const scope = useContext(paletteContext);
  if (!scope) throw new Error("CommandPalette parts must be rendered inside CommandPalette");
  return scope;
}

/**
 * Search host commands in a shared native modal dialog.
 * @keyboard ArrowDown, ArrowUp | Move the command highlight from the search field.
 * @keyboard Home, End | Highlight the first or last available command.
 * @keyboard Enter | Run the highlighted command when one is available.
 * @keyboard Escape | Request close of the topmost dialog.
 */
export function CommandPalette(
  {
    id = elementId("command-palette"),
    items,
    onRun,
    labels,
    children,
    render,
    ref,
    controller,
    ...props
  }: CommandPaletteProps,
  context: Context<typeof CommandPalette>,
) {
  const control = controller ?? createDialogController();
  const query = signal("");
  const chosen = signal<string | null>(null);
  const pending = signal(false);
  const pendingId = signal<string | null>(null);
  const failedId = signal<string | null>(null);
  const domVersion = signal(0);
  const liveLabels = derived(() => unwrap(labels) ?? {});
  const groups = derived(() =>
    groupCommands(uniqueListboxItems(unwrap(items), (item) => item.id).items),
  );
  const matching = derived(() =>
    groups.value.flatMap((group) =>
      group.commands.filter((command) => commandMatches(command, query.value)),
    ),
  );
  const enabled = derived(() => matching.value.filter((command) => !command.disabled));
  const active = derived(() => {
    const ids = enabled.value.map((command) => command.id);
    return chosen.value !== null && ids.includes(chosen.value) ? chosen.value : ids[0];
  });
  const announcements = createAnnouncements(context.runtime);
  let generation = 0;
  let alive = true;
  let invoking = false;
  let stopOpen = () => {};
  const scope: PaletteScope = {
    parts: context.parts,
    input: null,
    query,
    pending,
    labels: liveLabels,
    attachAnnouncer: announcements.attach,
    body() {
      return body();
    },
  };
  const listbox: ReturnType<typeof createListbox<string>> = createListbox({
    id,
    focus: "virtual",
    loop: true,
    highlighted: chosen,
    get controller() {
      return scope.input ?? undefined;
    },
    items: () =>
      matching.value.flatMap((command) => {
        const el = scope.input && elementByIdInRoot(scope.input, listbox.idForKey(command.id));
        return el
          ? [{ key: command.id, label: command.label, disabled: command.disabled, el }]
          : [];
      }),
  });
  context.onCleanup(() => {
    alive = false;
    generation++;
    stopOpen();
    listbox.dispose();
  });
  context.effect(() => {
    void matching.value;
    queueMicrotask(() => {
      if (alive) domVersion.value++;
    });
  });
  const run = (id: string, event: Event) => {
    const command = uniqueListboxItems(unwrap(items), (item) => item.id).items.find(
      (item) => item.id === id,
    );
    if (!command || command.disabled || !scope.state?.value || pending.value || invoking) return;
    const current = generation;
    failedId.value = null;
    const details = createChangeDetails("action-press" as const, event);
    const reject = () => {
      if (alive && generation === current && scope.state?.value) {
        failedId.value = id;
        announcements.announce(liveLabels.value.actionError ?? "Command failed.", "assertive");
      }
    };
    const done = () => {
      if (alive && generation === current && scope.state?.value && !details.canceled)
        control.setOpen(false, { reason: "close-press", event });
    };
    invoking = true;
    try {
      let result: void | Promise<void>;
      try {
        result = onRun(id, details);
      } catch {
        reject();
        return;
      }
      if (details.canceled) return;
      if (result) {
        pending.value = true;
        pendingId.value = id;
        void result.then(done, reject).finally(() => {
          if (alive && generation === current) {
            pending.value = false;
            pendingId.value = null;
          }
        });
      } else done();
    } finally {
      invoking = false;
    }
  };
  const navigate = (event: KeyboardEvent) => {
    chosen.value = active.value ?? null;
    const arrow = event.key === "ArrowDown" || event.key === "ArrowUp";
    const Keyboard = scope.input!.ownerDocument.defaultView!.KeyboardEvent;
    const navigation = arrow
      ? new Keyboard("keydown", { key: event.key, cancelable: true })
      : event;
    if (arrow) event.preventDefault();
    if (listbox.keydown(navigation) && chosen.value !== null) {
      const id = chosen.value;
      queueMicrotask(() => {
        if (alive && scope.input)
          elementByIdInRoot(scope.input, listbox.idForKey(id))?.scrollIntoView?.({
            block: "nearest",
          });
      });
    }
  };
  const listId = `${id}-list`;
  const body = () => (
    <>
      <div ref={context.parts.search}>
        <span aria-hidden="true" ref={context.parts.searchIcon}>
          <Icon name="search" />
        </span>
        <input
          type="text"
          role="combobox"
          aria-label={derived(() => liveLabels.value.search ?? "Search commands")}
          aria-expanded="true"
          aria-controls={listId}
          aria-autocomplete="list"
          aria-activedescendant={derived(
            () => (
              domVersion.value,
              active.value === undefined ? undefined : listbox.activeId(active.value)
            ),
          )}
          placeholder={derived(() => liveLabels.value.placeholder ?? "Type a command")}
          value={query}
          autoComplete="off"
          spellcheck="false"
          onInput={(event: Event) => {
            query.value = (event.currentTarget as HTMLInputElement).value;
            chosen.value = null;
          }}
          onKeyDown={(event: KeyboardEvent) => {
            if (event.isComposing || event.altKey || event.ctrlKey || event.metaKey) return;
            if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) navigate(event);
            else if (event.key === "Enter") {
              event.preventDefault();
              if (active.value !== undefined) run(active.value, event);
            }
          }}
          ref={[
            context.parts.input,
            (element: HTMLInputElement) => {
              scope.input = element;
              return () => {
                if (scope.input === element) scope.input = null;
              };
            },
          ]}
        />
      </div>
      <div
        id={listId}
        role="listbox"
        aria-label={derived(() => liveLabels.value.dialog ?? "Command palette")}
        aria-busy={derived(() => (pending.value ? "true" : undefined))}
        ref={context.parts.list}
      >
        {keyed(
          groups,
          (group) => group.key,
          (group) => {
            const headingId = `${id}-${group.value.key || "ungrouped"}`;
            const visible = derived(() =>
              group.value.commands.some((command) => commandMatches(command, query.value)),
            );
            return (
              <div
                role={group.value.name === undefined ? "presentation" : "group"}
                aria-labelledby={group.value.name === undefined ? undefined : headingId}
                hidden={derived(() => !visible.value)}
                ref={context.parts.group}
              >
                {group.value.name === undefined ? null : (
                  <div id={headingId} role="presentation" ref={context.parts.groupLabel}>
                    {derived(() => group.value.name ?? "")}
                  </div>
                )}
                {keyed(
                  derived(() => group.value.commands),
                  (command) => command.id,
                  (command) => {
                    const value = command.value.id;
                    let pointer: PointerEvent | undefined;
                    return (
                      <div
                        id={listbox.idForKey(value)}
                        role="option"
                        aria-selected={derived(() => String(active.value === value))}
                        aria-disabled={derived(() =>
                          command.value.disabled || pending.value ? "true" : undefined,
                        )}
                        data-pending={derived(() =>
                          pending.value && pendingId.value === value ? "" : undefined,
                        )}
                        data-error={derived(() => (failedId.value === value ? "" : undefined))}
                        hidden={derived(() => !commandMatches(command.value, query.value))}
                        onPointerDown={(event: PointerEvent) => {
                          pointer = event;
                        }}
                        onMouseDown={(event: MouseEvent) => event.preventDefault()}
                        onMouseMove={() => {
                          if (!pending.value && !command.value.disabled && active.value !== value)
                            chosen.value = value;
                        }}
                        onClick={(event: MouseEvent) => {
                          const origin =
                            event.detail !== 0 &&
                            pointer &&
                            event.timeStamp - pointer.timeStamp < 750
                              ? pointer
                              : event;
                          pointer = undefined;
                          run(value, origin);
                        }}
                        ref={[
                          context.parts.item,
                          (element: HTMLElement) =>
                            registerElementShortcut(
                              element,
                              () => command.value.shortcut,
                              () =>
                                !command.value.disabled &&
                                !pending.value &&
                                commandMatches(command.value, query.value) &&
                                scope.state?.value
                                  ? shortcutLayerPriority(element)
                                  : -1,
                              (event) => run(value, event),
                            ),
                        ]}
                      >
                        {derived(() => {
                          const icon = command.value.icon;
                          return icon ? (
                            <span aria-hidden="true" ref={context.parts.icon}>
                              <Icon name={icon} />
                            </span>
                          ) : null;
                        })}
                        <span ref={context.parts.label}>{derived(() => command.value.label)}</span>
                        {derived(() => {
                          const shortcut = command.value.shortcut;
                          return shortcut ? <Kbd keys={shortcut.split("+")} /> : null;
                        })}
                      </div>
                    );
                  },
                )}
              </div>
            );
          },
        )}
      </div>
      <p hidden={derived(() => matching.value.length > 0)} ref={context.parts.empty}>
        {derived(() => liveLabels.value.empty ?? "No matching commands")}
      </p>
      <p role="status" ref={context.parts.count}>
        {derived(
          () =>
            liveLabels.value.results?.(matching.value.length) ??
            (matching.value.length === 1 ? "1 command" : `${matching.value.length} commands`),
        )}
      </p>
    </>
  );
  return (
    <dialogAgentOwner.Provider value={context.parts.root}>
      <Dialog
        {...props}
        id={id}
        controller={control}
        modal={true}
        render={(bindings, state) => {
          scope.state = state.open;
          stopOpen = state.open.subscribe((open) => {
            generation++;
            pending.value = false;
            pendingId.value = null;
            failedId.value = null;
            if (open) {
              query.value = "";
              chosen.value = null;
            }
          });
          const value = projectDialogPart(bindings, context.parts.root, ref);
          return render ? render(value, state) : <div {...value} />;
        }}
      >
        <paletteContext.Provider value={scope}>{children}</paletteContext.Provider>
      </Dialog>
    </dialogAgentOwner.Provider>
  );
}
CommandPalette.meta = {
  name: "command-palette",
  parts: [
    "root",
    "trigger",
    "content",
    "search",
    "searchIcon",
    "input",
    "list",
    "group",
    "groupLabel",
    "item",
    "icon",
    "label",
    "empty",
    "count",
  ],
  agent: ["open", "close", "setOpen"],
} as const;

export interface CommandPaletteTriggerProps extends DialogPartProps {
  shortcut?: string;
}
export function CommandPaletteTrigger({
  children,
  render,
  ref,
  shortcut,
  ...props
}: CommandPaletteTriggerProps) {
  const scope = usePalette();
  return (
    <DialogTrigger
      {...props}
      shortcut={shortcut}
      render={(bindings, state) => {
        const value = { ...projectDialogPart(bindings, scope.parts.trigger, ref), children };
        return render ? (
          render(value, state)
        ) : (
          <button {...value} type="button">
            {children}
          </button>
        );
      }}
    />
  );
}
export interface CommandPaletteContentProps extends DialogContentProps {
  children?: never;
}
export function CommandPaletteContent({ render, ref, ...props }: CommandPaletteContentProps) {
  const scope = usePalette();
  return (
    <DialogContent
      aria-label={derived(() => scope.labels.value.dialog ?? "Command palette")}
      {...props}
      initialFocus={props.initialFocus ?? (() => scope.input)}
      render={(bindings, state) => {
        const value = {
          ...projectDialogPart(bindings, scope.parts.content, [ref, scope.attachAnnouncer]),
          "aria-busy": derived(() => (scope.pending.value ? "true" : undefined)),
          children: scope.body(),
        };
        return render ? render(value, state) : <dialog {...value} />;
      }}
    />
  );
}
