import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Inline, StatusDot, type WorkStatus } from "meowtail";
import { SchemePair } from "./scheme-pair";

const states: readonly [WorkStatus, string, string][] = [
  ["running", "In progress / underway", "accent · pulse"],
  ["success", "Connected / enabled / goal completed", "success · solid"],
  ["returned", "Run returned", "success · hollow; returned does not mean the goal is complete"],
  ["warning", "Waiting for your answer / reminder", "warning · the only color that interrupts you"],
  ["error", "Incomplete / unreadable", "danger"],
  ["unknown", "Status unconfirmed / not detected", "hollow · does not pretend to know"],
  ["idle", "Idle", "solid gray · a known quiet state"],
  ["queued", "Queued", "waiting to start"],
  ["waiting", "Waiting", "paused for input"],
  ["canceled", "Canceled", "stopped before completion"],
];

export const StatusDotStory = defineStory({
  id: "status-dot",
  title: "Status Dot · Status semantics",
  group: "Feedback and labels",
  groupOrder: 80,
  component: "StatusDot",
  variant: "Status semantics",
  description:
    "One dot expresses one state only: an accent pulse means something is happening, green means returned or connected, orange means it waits for you, red means failure, and a hollow gray dot means not yet verified. The dot carries no text of its own, so a description must sit next to it.",
  covers: [
    "StatusDot all states",
    "glyph appearance beside each dot",
    "halo running/success",
    "size 6/8/10",
    "inline with text",
    "light and dark",
  ],
  render() {
    return (
      <SchemePair>
        {() => (
          <div style={{ display: "grid", gap: "18px" }}>
            <div style={{ display: "grid", gap: "10px" }}>
              {states.map(([state, label, note]) => (
                <div style={{ display: "flex", alignItems: "center", gap: "10px" }}>
                  <StatusDot status={state} />
                  <StatusDot status={state} variant="glyph" />
                  <StatusDot status={state} variant="step" />
                  <strong style={{ fontWeight: "500" }}>{label}</strong>
                  <span style={{ color: "var(--ui-ink-tertiary)" }}>{note}</span>
                </div>
              ))}
            </div>
            <Inline align="center" gap="compact">
              <span style={{ fontSize: "12.5px", color: "var(--ui-ink-secondary)" }}>
                With halo (the only leading status on a page)
              </span>
              <StatusDot status="running" halo />
              <StatusDot status="success" size={7} halo />
            </Inline>
            <Inline align="center" gap="compact">
              <span style={{ fontSize: "12.5px", color: "var(--ui-ink-secondary)" }}>
                Sizes 6 / 8 / 10
              </span>
              <StatusDot status="running" size={6} />
              <StatusDot status="running" />
              <StatusDot status="running" size={10} />
              <StatusDot status="returned" size={10} />
            </Inline>
          </div>
        )}
      </SchemePair>
    );
  },
});
