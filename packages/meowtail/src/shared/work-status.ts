import type { WorkStatus } from "../components/status-dot";

/** A default label for host-supplied work facts; it does not infer a public reply. */
export function workStatusLabel(status: WorkStatus): string {
  switch (status) {
    case "queued":
      return "Queued";
    case "running":
      return "Running";
    case "waiting":
      return "Waiting";
    case "success":
      return "Completed";
    case "returned":
      return "Returned";
    case "warning":
      return "Warning";
    case "error":
      return "Error";
    case "canceled":
      return "Canceled";
    case "idle":
      return "Idle";
    case "unknown":
      return "Unconfirmed result";
  }
}
