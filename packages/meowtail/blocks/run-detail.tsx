import { h, type Child } from "meowjsx";
import {
  Inline,
  LayoutItem,
  Progress,
  Stack,
  Stat,
  StatLabel,
  StatValue,
  StatDetail,
  StatGroup,
} from "meowtail";
import { Terminal } from "meowtail/content";
import { AgentRun, type RunStep } from "./console-parts";

export interface RunDetailProps {
  /** Summary figures such as status, duration, agent and steps done. */
  stats: readonly { label: string; value: Child; detail?: string }[];
  steps: readonly RunStep[];
  /** Steps completed out of the total, for the progress strip; `danger` once the run failed. */
  progress: { value: number; max: number; label: string; tone?: "accent" | "warning" | "danger" };
  /** The step whose log is shown, as its command line. Without a log the steps take the full width. */
  logTitle?: string;
  running?: boolean;
  log?: readonly string[];
  runTitle: Child;
  runFacts: string;
  /** Sections after the steps, such as the prompt, inputs and outputs. */
  children?: Child;
}

/** One run: summary figures, a progress strip, its steps and the selected step's log. */
export function RunDetail(props: RunDetailProps) {
  return (
    <Stack gap="section">
      <StatGroup aria-label="Run summary">
        {props.stats.map((stat) => (
          <Stat density="compact">
            <StatLabel>{stat.label}</StatLabel>
            <StatValue>{stat.value}</StatValue>
            {stat.detail != null ? <StatDetail>{stat.detail}</StatDetail> : null}
          </Stat>
        ))}
      </StatGroup>
      <Progress
        aria-label={props.progress.label}
        value={props.progress.value}
        max={props.progress.max}
        tone={props.progress.tone}
      />
      <Inline gap="section" align="start" wrap>
        <LayoutItem basis={320} grow shrink>
          <AgentRun title={props.runTitle} facts={props.runFacts} steps={props.steps} />
        </LayoutItem>
        {props.log ? (
          <LayoutItem basis={360} grow shrink>
            <Terminal
              command={props.logTitle ?? "Log"}
              output={props.log.join("\n")}
              running={props.running}
              maxLines={14}
            />
          </LayoutItem>
        ) : null}
      </Inline>
      {props.children}
    </Stack>
  );
}
