import { h } from "meowjsx";
import { Alert } from "meowtail";
import { AlertDescription } from "meowtail";
import { CoordinationBoard } from "./coordination-board";
import { consoleShell } from "./console-data";

export function BoardPage() {
  return consoleShell(
    "goals",
    "Board",
    <CoordinationBoard
      notices={
        <Alert tone="warning" layout="bar">
          <AlertDescription>One goal file could not be read.</AlertDescription>
        </Alert>
      }
      goals={[
        {
          id: "g1",
          title: "Ship the console redesign",
          health: { state: "success", label: "On track" },
          done: 2,
          total: 4,
          facts: "moved 30m ago",
        },
        {
          id: "g2",
          title: "CLI parity with the web console",
          health: { state: "warning", label: "Stale" },
          done: 1,
          total: 3,
          facts: "moved 6d ago",
        },
      ]}
      goalsLink={{ label: "View goals", href: "#goals" }}
      runsLink={{ label: "View runs", href: "#runs" }}
      findings={[
        {
          id: "f1",
          title: "Daemon restart test depends on the wall clock",
          state: "blocked",
          facts: ["f-1", "found by nightly-review"],
          tag: { label: "Medium", tone: "warning" },
        },
      ]}
      running={[
        {
          id: "r1",
          title: "herdr-work · t-101",
          state: "running",
          facts: ["run-7f3a", "claude"],
          age: "3m 4s",
        },
      ]}
      queue={[
        {
          id: "t-108",
          title: "Document the Context path protocol",
          state: "pending",
          rank: 1,
          facts: ["t-108", "core"],
          tag: { label: "P2" },
        },
        {
          id: "t-102",
          title: "Split the sidebar into a reusable component",
          state: "pending",
          rank: 2,
          facts: ["t-102", "web"],
        },
      ]}
    />,
  );
}
