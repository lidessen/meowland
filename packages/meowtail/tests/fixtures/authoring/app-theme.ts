import { defineMeowtailTheme } from "meowtail/theme";
import { listRowStyles, Item } from "./item";
import { planBadgeStyles, PlanBadge } from "./plan-badge";
import { statCardStyles, StatCard } from "./stat-card";

export const appStyles = [planBadgeStyles, statCardStyles, listRowStyles] as const;

export const appComponents = [PlanBadge, StatCard, Item] as const;

export const appTheme = defineMeowtailTheme({ styles: [...appStyles] });
