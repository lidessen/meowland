import { h, keyed, type Child, type Context, type Props } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";

export interface TableOfContentsItem {
  /** The exact, nonempty id on the target heading. Unique across the outline. */
  readonly id: string;
  readonly label: string;
  readonly level: 1 | 2 | 3 | 4 | 5 | 6;
}

export interface TableOfContentsLabels {
  /** Accessible name when the host supplies neither aria-label nor aria-labelledby. */
  navigation?: string;
}

export interface TableOfContentsProps extends Props {
  /** Live document-order headings. Pass a new array through a Signal to update the outline. */
  items: MaybeSignal<readonly TableOfContentsItem[]>;
  /** Live host-owned heading id. Omit it or pass null when there is no current location. */
  activeId?: MaybeSignal<string | null>;
  /** Live landmark copy. Defaults to "On this page". */
  labels?: MaybeSignal<TableOfContentsLabels>;
  children?: never;
}

interface HeadingBranch {
  item: TableOfContentsItem;
  children: HeadingBranch[];
}

function buildOutline(items: readonly TableOfContentsItem[]): readonly HeadingBranch[] {
  const roots: HeadingBranch[] = [];
  const ancestors: HeadingBranch[] = [];
  for (const item of items) {
    while (ancestors.length && ancestors.at(-1)!.item.level >= item.level) ancestors.pop();

    const branch = { item, children: [] };
    const parent = ancestors.at(-1);
    (parent?.children ?? roots).push(branch);
    ancestors.push(branch);
  }
  return roots;
}

/**
 * Document navigation using native fragment links. Each heading nests under the closest
 * preceding heading of a lower level. Skipped levels do not create intermediate entries.
 * @keyboard Tab, Shift+Tab | Move between links in document order.
 * @keyboard Enter | Follow the focused link to its heading.
 */
export function TableOfContents(
  { items, activeId, labels, ref, ...props }: TableOfContentsProps,
  context: Context<typeof TableOfContents>,
) {
  const parts = context.parts;
  const outline = derived(() => buildOutline(unwrap(items)));
  const renderList = (branches: MaybeSignal<readonly HeadingBranch[]>): Child => (
    <ol ref={parts.list} role="list" hidden={derived(() => unwrap(branches).length === 0)}>
      {keyed(
        branches,
        ({ item }) => item.id,
        (branch) => {
          const id = branch.value.item.id;
          return (
            <li ref={parts.item}>
              <a
                ref={parts.link}
                href={`#${encodeURIComponent(id)}`}
                aria-current={derived(() => (unwrap(activeId) === id ? "location" : undefined))}
              >
                {derived(() => branch.value.item.label)}
              </a>
              {renderList(derived(() => branch.value.children))}
            </li>
          );
        },
      )}
    </ol>
  );

  return (
    <nav
      {...props}
      ref={[parts.root, ref]}
      aria-label={derived(
        () =>
          unwrap(props["aria-label"]) ??
          (unwrap(props["aria-labelledby"])
            ? undefined
            : (unwrap(labels)?.navigation ?? "On this page")),
      )}
    >
      {renderList(outline)}
    </nav>
  );
}

TableOfContents.meta = {
  name: "table-of-contents",
  parts: ["root", "list", "item", "link"],
} as const;
