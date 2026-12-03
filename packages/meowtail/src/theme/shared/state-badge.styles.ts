import { css, parts } from "meowcss/meowjsx";
import { uiTokens } from "../tokens";

import type { Status } from "../../components/status";
import type { StatusDot } from "../../components/status-dot";
import type { Terminal } from "../../components/terminal";
import { selectorForPart } from "../selectors";
import type { PartDescriptor } from "meowjsx";
const statusPartRefs = parts<typeof Status>("status");
const statusDotPartRefs = parts<typeof StatusDot>("status-dot");
const terminalPartRefs = parts<typeof Terminal>("terminal");
/*
 * One state badge for every place a state sits on a title line: Status, a tool row, a task
 * header. A dot is the state mark and a word names it, on a soft tint of the state's ink; the
 * badge is the only color in its row. A longer account of the state is the host's fact line
 * beneath the title. Work and message carriers set their own state; ChatStatus paints presence.
 */
const selectors = (refs: readonly PartDescriptor[]) =>
  `:where(${refs.map((ref) => selectorForPart(ref)).join(", ")})`;
const dot = statusDotPartRefs.root;

/**
 * The badge rules for a set of badge parts. `work` lists the parts that carry `data-status`;
 * `presence` is the selector for parts that carry `data-presence`, when the set has one.
 */
export function badgeRules(
  badgeParts: readonly PartDescriptor[],
  workParts: readonly PartDescriptor[],
  presenceRoot?: PartDescriptor,
) {
  const badges = selectors(badgeParts);
  const work = (name: string) => `:where(${selectors(workParts)}[data-status="${name}"])`;
  const presence = (name: string) =>
    presenceRoot ? `, :where(${selectorForPart(presenceRoot)}[data-presence="${name}"])` : "";
  return css`
    ${badges} {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      flex: 0 0 auto;
      box-sizing: border-box;
      /* A badge hugs its words wherever it is placed, never stretching with a stack. */
      width: fit-content;
      max-width: 100%;
      min-height: 20px;
      padding: 2px 8px;
      /* Half the one-line height: a pill on one line, a soft block if a long label wraps. */
      border-radius: ${uiTokens.radius.lg};
      background: ${uiTokens.surface.fill};
      color: ${uiTokens.ink.secondary};
      font: ${uiTokens.type.weight.medium} ${uiTokens.type.micro} / ${uiTokens.type.line.micro}
        ${uiTokens.type.sans};
      letter-spacing: 0;
      overflow-wrap: anywhere;
    }
    ${badges} > ${selectorForPart(dot)} {
      flex: 0 0 auto;
      align-self: flex-start;
      width: 6px;
      height: 6px;
      margin-top: 5px;
    }
    ${work("running")}${presence("busy")} {
      background: ${uiTokens.accent.soft};
      color: ${uiTokens.accent.ink};
    }
    ${work("success")},
    ${work("returned")}${presence("online")} {
      background: color-mix(in srgb, ${uiTokens.status.success} 10%, transparent);
      color: ${uiTokens.status.success};
    }
    ${work("warning")},
    ${work("waiting")}${presence("waiting")} {
      background: color-mix(in srgb, ${uiTokens.status.warning} 12%, transparent);
      color: ${uiTokens.status.warning};
    }
    ${work("error")}${presence("error")} {
      background: color-mix(in srgb, ${uiTokens.status.danger} 10%, transparent);
      color: ${uiTokens.status.danger};
    }
    ${work("idle")}${presence("idle")} {
      color: ${uiTokens.ink.tertiary};
    }
  `;
}

/** The core badges: Status and a terminal's run state. */
export const stateBadgeStyles = /* @__PURE__ */ badgeRules(
  [statusPartRefs.root, terminalPartRefs.status],
  [statusPartRefs.root, terminalPartRefs.status],
);
