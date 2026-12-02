import { h } from "meowjsx";
import { GoalTracker } from "./goal-tracker";
import { consoleShell } from "./console-data";

export function GoalsPage() {
  return consoleShell(
    "goals",
    "Goals",
    <GoalTracker
      goals={[
        {
          id: "g1",
          title: "Ship the console redesign",
          status: "active",
          milestones: [
            { id: "1", label: "Settle navigation", done: true },
            { id: "2", label: "Task workbench", done: true },
            { id: "3", label: "Run detail timeline", done: false },
            { id: "4", label: "Cells management", done: false },
          ],
        },
        {
          id: "g2",
          title: "CLI parity with the web console",
          status: "active",
          milestones: [
            { id: "1", label: "dry-run", done: true },
            { id: "2", label: "JSON output everywhere", done: false },
          ],
        },
        {
          id: "g3",
          title: "Contributor documentation",
          status: "done",
          milestones: [{ id: "1", label: "Architecture page", done: true }],
        },
      ]}
    />,
  );
}
