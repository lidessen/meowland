import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { BlockFrame } from "./block-frame";
import { ProductDashboard } from "../blocks/dashboard-01";

export const ProductDashboardBlockStory = defineStory({
  id: "block-dashboard-01",
  title: "Product Dashboard · Figures, trend and recent orders",
  group: "Composition examples",
  groupOrder: 110,
  variant: "Stat cards, a chart and a data table",
  description:
    "The general product dashboard: four figures with their change, a weekly revenue chart compared with last year, and a table of the latest orders.",
  covers: ["Stat", "Chart line", "Table", "Status", "Card"],
  render: () => (
    <BlockFrame>
      <ProductDashboard />
    </BlockFrame>
  ),
});
