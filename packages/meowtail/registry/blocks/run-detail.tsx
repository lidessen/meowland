import { h, type Child } from "meowjsx";
import { Grid, Inline, LayoutItem, Progress, Stack, Stat, TerminalBlock } from "meowtail";
import { AgentRun, type RunStep } from "./console-parts";

export interface RunDetailProps {
  /** Summary figures such as status, duration, agent and steps done. */
  stats: readonly { label: string; value: Child; detail?: string }[];
  steps: readonly RunStep[];
  /** Steps completed out of the total, for the progress strip. */
  progress: { value: number; max: number; label: string };
  /** The step whose log is shown, as its command line. */
  logTitle: string;
  running?: boolean;
  log: readonly string[];
  runTitle: Child;
  runFacts: string;
}

/** One run: summary figures, a progress strip, its steps and the selected step's log. */
export function RunDetail(props: RunDetailProps) {
  return (
    <Stack gap="normal">
      <Grid columns="auto" minColumnWidth="compact" gap="compact">
        {props.stats.map((stat) => (
          <Stat label={stat.label} value={stat.value} detail={stat.detail} />
        ))}
      </Grid>
      <Progress
        label={props.progress.label}
        value={props.progress.value}
        max={props.progress.max}
      />
      <Inline gap="normal" align="start" wrap>
        <LayoutItem basis={320} grow shrink>
          <AgentRun title={props.runTitle} facts={props.runFacts} steps={props.steps} />
        </LayoutItem>
        <LayoutItem basis={360} grow shrink>
          <TerminalBlock
            command={props.logTitle}
            output={props.log.join("\n")}
            running={props.running}
            maxLines={14}
          />
        </LayoutItem>
      </Inline>
    </Stack>
  );
}
