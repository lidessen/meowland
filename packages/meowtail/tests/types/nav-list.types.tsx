import { h } from "meowjsx";
import { signal } from "meowjsx/signal";
import {
  NavList,
  NavListGroup,
  NavListGroupTitle,
  NavListList,
  NavListItem,
  NavListItemLabel,
  NavListItemBadge,
  NavListItemIcon,
} from "../../src/components";
const current = signal(true);
const composed = (
  <NavList aria-label="Documentation" layout="rail">
    <NavListGroup>
      <NavListGroupTitle>Components</NavListGroupTitle>
      <NavListList>
        <NavListItem current={current} render={(props) => <a {...props} href="/page" />}>
          <NavListItemIcon>P</NavListItemIcon>
          <NavListItemLabel>Page</NavListItemLabel>
          <NavListItemBadge>New</NavListItemBadge>
        </NavListItem>
        <NavListItem onClick={() => {}}>
          <NavListItemLabel>Open command palette</NavListItemLabel>
        </NavListItem>
      </NavListList>
    </NavListGroup>
  </NavList>
);
void composed;
const oldHref = (
  // @ts-expect-error Navigation items render native links explicitly.
  <NavListItem href="/page">
    <NavListItemLabel>Page</NavListItemLabel>
  </NavListItem>
);
// @ts-expect-error Navigation groups are composed as children.
const oldGroups = <NavList label="Docs" groups={[]} />;
void [oldHref, oldGroups];
