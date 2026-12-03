import {
  NavigationData,
  type BlockNavigationGroup as SidebarGroup,
  type BlockNavigationItem,
} from "./navigation-data";
import { h, keyed, type Child } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import {
  ActionRow,
  DetailSection,
  Grid,
  MetaRow,
  PageFrame,
  SearchInput,
  Stack,
  DetailSectionBody,
  DetailSectionHeader,
  DetailSectionTitle,
  type SearchInputProps,
} from "meowtail";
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
}

/** A searchable master list alongside a host-provided detail. */
export function ListAndDetail(props: ListAndDetailProps) {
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
      <Grid minColumnWidth="compact">
        <Stack>
          <SearchInput
            aria-label={props.searchLabel}
            value={props.searchValue}
            onValueChange={props.onSearchValueChange}
          />
          <NavigationData
            label={props.listLabel}
            groups={props.groups}
            activeId={props.activeId}
            onSelect={props.onSelect}
          />
        </Stack>
        <DetailSection>
          <DetailSectionHeader>
            <DetailSectionTitle>{props.detailTitle}</DetailSectionTitle>
          </DetailSectionHeader>
          <DetailSectionBody>
            <Stack>
              <MetaRow>{metadata}</MetaRow>
              {props.children}
              {props.actions ? <ActionRow>{props.actions}</ActionRow> : null}
            </Stack>
          </DetailSectionBody>
        </DetailSection>
      </Grid>
    </PageFrame>
  );
}
