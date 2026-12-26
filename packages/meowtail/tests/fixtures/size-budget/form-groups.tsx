import {
  assembleMeowtailTheme,
  cardStyleGroup,
  formStyleGroup,
  layoutStyleGroup,
} from "meowtail/theme";
import { mountFormPage } from "./form-page";

export function mountFormGroups(root: HTMLElement): () => void {
  return mountFormPage(
    root,
    assembleMeowtailTheme({ groups: [layoutStyleGroup, cardStyleGroup, formStyleGroup] }),
  );
}
