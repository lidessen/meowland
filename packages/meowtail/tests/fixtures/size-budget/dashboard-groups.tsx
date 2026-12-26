import {
  assembleMeowtailTheme,
  buttonStyleGroup,
  cardStyleGroup,
  dataDisplayStyleGroup,
  pageShellStyleGroup,
  statusStyleGroup,
} from "meowtail/theme";
import { mountDashboardPage } from "./dashboard-page";

export function mountDashboardGroups(root: HTMLElement): () => void {
  return mountDashboardPage(
    root,
    assembleMeowtailTheme({
      groups: [
        buttonStyleGroup,
        cardStyleGroup,
        pageShellStyleGroup,
        statusStyleGroup,
        dataDisplayStyleGroup,
      ],
    }),
  );
}
