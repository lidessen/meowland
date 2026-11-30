import type { WorkStatus } from "../components/status-dot";

/** Existing carrier vocabulary, retained only until those carriers migrate to WorkStatus. */
export type LegacyStatusTone =
  | "processing"
  | "success"
  | "returned"
  | "warning"
  | "danger"
  | "unknown"
  | "idle";

export function legacyStatusToWorkStatus(tone: LegacyStatusTone | undefined): WorkStatus {
  switch (tone) {
    case "processing":
      return "running";
    case "danger":
      return "error";
    case undefined:
      return "unknown";
    default:
      return tone;
  }
}
