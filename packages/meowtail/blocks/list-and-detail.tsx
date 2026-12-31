import {
  NavigationData,
  type BlockNavigationGroup as SidebarGroup,
  type BlockNavigationItem,
} from "./navigation-data";
import { h, keyed, type Child, type ComponentRenderContext } from "meowjsx";
import { derived, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import {
  ActionRow,
  Button,
  Grid,
  MetaRow,
  Page,
  PageFrame,
  SearchInput,
  Section,
  SectionContent,
  SectionHeader,
  SectionTitle,
  Stack,
  type SearchInputProps,
} from "meowtail";
import { Icon } from "meowtail/icons";
import { MetaRowItem, MetaRowLabel, MetaRowIcon } from "meowtail";

export interface BlockMetaItem {
  icon?: Child;
  label: Child;
}
export interface ListAndDetailProps {
  searchLabel: string;
  searchValue?: MaybeSignal<string>;
  onSearchValueChange?: SearchInputProps["onValueChange"];
  listLabel: string;
  /** Groups are fixed for the mount; the host owns filtering and remounting. */
  groups: readonly SidebarGroup[];
  activeId?: MaybeSignal<string>;
  onSelect?: (item: BlockNavigationItem) => void;
  detailTitle: Child;
  metadata: MaybeSignal<readonly BlockMetaItem[]>;
  actions?: Child;
  children?: Child;
  /** The back control's text when the list and the detail take turns. */
  backLabel?: string;
  /** Width in pixels at or below which the list and the detail take turns. */
  compactBelow?: number;
}

/**
 * A searchable master list alongside a host-provided detail. The block measures its own width:
 * at or below `compactBelow` the list and the detail take turns, and the detail leads with a back
 * control.
 */
export function ListAndDetail(props: ListAndDetailProps, context: ComponentRenderContext) {
  const compact = signal(false);
  const open = signal(false);
  let root: HTMLElement | undefined;
  let back: HTMLButtonElement | undefined;
  let lastItem: HTMLElement | undefined;
  let frame: number | undefined;
  const focusNextFrame = (target: () => HTMLElement | undefined | null) => {
    const view = root?.ownerDocument.defaultView;
    if (!view) return;
    if (frame !== undefined) view.cancelAnimationFrame(frame);
    frame = view.requestAnimationFrame(() => {
      frame = undefined;
      const element = target();
      if (element?.isConnected && element.getClientRects().length)
        element.focus({ preventScroll: true });
    });
  };
  context.onCleanup(() => {
    if (frame !== undefined) root?.ownerDocument.defaultView?.cancelAnimationFrame(frame);
  });
  const observeWidth = (element: HTMLElement) => {
    root = element;
    const view = element.ownerDocument.defaultView;
    if (!view?.ResizeObserver) return;
    const compactBelow = props.compactBelow ?? 680;
    const observer = new view.ResizeObserver((entries) => {
      compact.value = entries[0]!.contentRect.width <= compactBelow;
    });
    observer.observe(element);
    queueMicrotask(() => {
      if (element.isConnected) compact.value = element.clientWidth <= compactBelow;
    });
    return () => {
      observer.disconnect();
      if (root === element) root = undefined;
    };
  };
  const listHidden = derived(() => compact.value && open.value);
  const detailHidden = derived(() => compact.value && !open.value);
  const metadata = keyed(
    derived(() => unwrap(props.metadata).map((item, index) => ({ item, index }))),
    (entry) => entry.index,
    (entry) => (
      <MetaRowItem>
        {derived(() => {
          const icon = entry.value.item.icon;
          return icon === undefined || icon === null ? null : <MetaRowIcon>{icon}</MetaRowIcon>;
        })}
        <MetaRowLabel>{derived(() => entry.value.item.label)}</MetaRowLabel>
      </MetaRowItem>
    ),
  );
  return (
    <PageFrame variant="page">
      <div ref={observeWidth}>
        <Grid minColumnWidth="compact">
          <div hidden={listHidden}>
            <Stack>
              <SearchInput
                aria-label={props.searchLabel}
                placeholder={`${props.searchLabel}\u2026`}
                value={props.searchValue}
                onValueChange={props.onSearchValueChange}
              />
              <NavigationData
                label={props.listLabel}
                groups={props.groups}
                activeId={props.activeId}
                onSelect={(item) => {
                  lastItem = (root?.ownerDocument.activeElement as HTMLElement | null) ?? undefined;
                  props.onSelect?.(item);
                  open.value = true;
                  if (compact.value) focusNextFrame(() => back);
                }}
              />
            </Stack>
          </div>
          <div hidden={detailHidden}>
            <Stack>
              <div hidden={derived(() => !compact.value)}>
                <Button
                  variant="quiet"
                  size="small"
                  ref={(element: HTMLButtonElement) => {
                    back = element;
                  }}
                  onClick={() => {
                    open.value = false;
                    focusNextFrame(() => lastItem);
                  }}
                >
                  <Icon name="arrow-left" size={14} />
                  {props.backLabel ?? "Back to list"}
                </Button>
              </div>
              <Page width="full">
                <Section titled>
                  <SectionHeader>
                    <SectionTitle>{props.detailTitle}</SectionTitle>
                  </SectionHeader>
                  <SectionContent>
                    <Stack>
                      <MetaRow>{metadata}</MetaRow>
                      {props.children}
                      {props.actions ? <ActionRow>{props.actions}</ActionRow> : null}
                    </Stack>
                  </SectionContent>
                </Section>
              </Page>
            </Stack>
          </div>
        </Grid>
      </div>
    </PageFrame>
  );
}
