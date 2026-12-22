import { partSlot } from "meowjsx/runtime";
import { chatStyles, defineMeowtailTheme } from "meowtail/theme";
import { indexThemeVariables, variablesForSlots, type CatalogMeta } from "meowbook/catalog";

export function componentSlots(meta: CatalogMeta): { part: string; slot: string }[] {
  return meta.parts.map((part) => ({ part, slot: partSlot({ component: meta.name, part }) }));
}

export const catalogThemeCss = defineMeowtailTheme({ families: [chatStyles] }).cssText;

const variableIndex = indexThemeVariables(catalogThemeCss);

export function themeVariables(meta: CatalogMeta | undefined): string[] {
  return meta
    ? variablesForSlots(
        variableIndex,
        componentSlots(meta).map(({ slot }) => slot),
      )
    : [];
}
