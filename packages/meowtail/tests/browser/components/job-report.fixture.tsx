import { createRuntime, h } from "meowjsx";
import { derived, mapSignal, signal } from "meowjsx/signal";
import { createWebRenderer } from "meowjsx/web";
import { themeAttributes } from "meowcss";
import { createMeowtail } from "../../../src/registry/factory";
import { Avatar } from "../../../src/components/avatar";
import { Badge } from "../../../src/components/badge";
import { Card } from "../../../src/components/card";
import { CardContent } from "../../../src/components/card-content";
import { CardDescription } from "../../../src/components/card-description";
import { CardHeader } from "../../../src/components/card-header";
import { CardTitle } from "../../../src/components/card-title";
import { Container } from "../../../src/components/container";
import { Inline } from "../../../src/components/inline";
import { Link } from "../../../src/components/link";
import { Progress } from "../../../src/components/progress";
import { Separator } from "../../../src/components/separator";
import { Spinner } from "../../../src/components/spinner";
import { Stack } from "../../../src/components/stack";
import { StatusDot, type WorkStatus } from "../../../src/components/status-dot";
import { Text } from "../../../src/components/text";
import { Toggle } from "../../../src/components/toggle";
import {
  defineMeowtailTheme,
  doodlePreset,
  irisPreset,
  journalPreset,
  meowPreset,
  ottrPreset,
  pinePreset,
  standardOptions,
  standardPreset,
  type MeowtailPreset,
  type MeowtailTheme,
} from "../../../src/theme";

const presets = {
  standard: standardPreset,
  journal: journalPreset,
  meow: meowPreset,
  ottr: ottrPreset,
  doodle: doodlePreset,
  pine: pinePreset,
  iris: irisPreset,
} as const satisfies Record<string, MeowtailPreset>;

export type ThemePresetName = keyof typeof presets;

export interface MountJobReportOptions {
  preset?: ThemePresetName;
  scheme?: "light" | "dark";
  density?: "comfortable" | "compact";
  direction?: "ltr" | "rtl";
}

export interface UpdateJobReportOptions {
  preset?: ThemePresetName;
  scheme?: "light" | "dark";
  density?: "comfortable" | "compact";
  direction?: "ltr" | "rtl";
  progress?: number;
  completed?: number;
}

interface JobRecord {
  id: string;
  title: string;
  owner: string;
  avatarSrc?: string;
  env: "production" | "staging" | "canary";
  category: string;
  identifier: string;
  priority?: "p0";
  status: WorkStatus;
  statusText: string;
  statusVariant: "dot" | "glyph" | "step";
  halo?: boolean;
  progress?: number;
  progressTone?: "accent" | "warning" | "danger";
  duration: string;
  active?: boolean;
  spinnerText?: string;
  attention?: boolean;
}

function avatarDataUri(initials: string, bg: string): string {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="64" height="64" viewBox="0 0 64 64"><rect width="64" height="64" rx="12" fill="${bg}"/><text x="50%" y="54%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui,sans-serif" font-size="24" font-weight="600">${initials}</text></svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

const jobs: readonly JobRecord[] = [
  {
    id: "4821",
    title: "deploy-checkout-worker-canary-eu-west-1-20261224-r4",
    owner: "Maya Lin",
    avatarSrc: avatarDataUri("ML", "#2563eb"),
    env: "production",
    category: "deploy",
    identifier: "sha:9f31c2e",
    priority: "p0",
    status: "running",
    statusText: "Running",
    statusVariant: "dot",
    halo: true,
    progress: 54,
    progressTone: "accent",
    duration: "04m 12s",
    active: true,
    spinnerText: "Streaming logs",
  },
  {
    id: "4822",
    title: "apply-billing-ledger-schema-migration",
    owner: "Devon Brooks",
    env: "production",
    category: "migration",
    identifier: "eu-west-1",
    status: "waiting",
    statusText: "Waiting",
    statusVariant: "glyph",
    progress: 84,
    progressTone: "warning",
    duration: "11m 05s",
    attention: true,
  },
  {
    id: "4823",
    title: "verify-checkout-contract-smoke-suite",
    owner: "Priya Nair",
    avatarSrc: avatarDataUri("PN", "#0f766e"),
    env: "staging",
    category: "verify",
    identifier: "shard-3",
    priority: "p0",
    status: "error",
    statusText: "Failed",
    statusVariant: "glyph",
    progress: 38,
    progressTone: "danger",
    duration: "02m 48s",
    attention: true,
  },
  {
    id: "4824",
    title: "build-edge-runtime-container-image",
    owner: "Ada",
    env: "production",
    category: "build",
    identifier: "v2.14.3",
    status: "success",
    statusText: "Succeeded",
    statusVariant: "glyph",
    progress: 100,
    progressTone: "accent",
    duration: "06m 19s",
  },
  {
    id: "4825",
    title: "snapshot-warehouse-replica-verification",
    owner: "Chen Wei",
    env: "canary",
    category: "backup",
    identifier: "us-east-2",
    status: "returned",
    statusText: "Returned",
    statusVariant: "step",
    progress: 96,
    progressTone: "warning",
    duration: "14m 22s",
  },
  {
    id: "4826",
    title: "publish-release-attestation-bundle",
    owner: "Sam Rivera",
    env: "staging",
    category: "audit",
    identifier: "queue-b",
    status: "queued",
    statusText: "Queued",
    statusVariant: "dot",
    duration: "00m 00s",
    active: true,
  },
];

// Minimal scenario layout only; no overrides to Meowtail component parts or theme tokens.
const layoutCss = `
  body { margin: 0; }
  #host {
    min-height: 100vh;
    background: var(--ui-surface-canvas);
    color: var(--ui-ink-primary);
  }
  .jr-header-bar {
    display: flex;
    flex-wrap: wrap;
    align-items: center;
    justify-content: space-between;
    gap: 12px;
  }
  .jr-ring-meta {
    display: inline-flex;
    align-items: center;
    gap: 12px;
    min-width: 0;
  }
  .jr-list {
    display: grid;
    gap: 0;
  }
  .jr-row {
    display: grid;
    grid-template-columns: minmax(0, 1.8fr) minmax(104px, 0.7fr) minmax(128px, 1fr) auto;
    align-items: center;
    gap: 12px;
    padding-block: 10px;
    border-top: 1px solid var(--ui-line-divider);
  }
  .jr-row:first-child {
    border-top: 0;
  }
  .jr-row[hidden] {
    display: none;
  }
  .jr-job-head {
    display: grid;
    gap: 4px;
    min-width: 0;
  }
  .jr-status-cell {
    display: grid;
    gap: 4px;
    min-width: 0;
  }
  .jr-status-line {
    display: inline-flex;
    align-items: center;
    gap: 6px;
    min-width: 0;
  }
  .jr-progress-cell {
    display: grid;
    gap: 4px;
    min-width: 0;
  }
  .jr-owner-cell {
    display: inline-flex;
    align-items: center;
    gap: 8px;
    justify-content: flex-end;
    min-width: 0;
  }
  .jr-tabular {
    font-variant-numeric: tabular-nums;
  }
  @media (max-width: 640px) {
    .jr-row {
      grid-template-columns: minmax(0, 1fr);
      gap: 8px;
    }
    .jr-owner-cell {
      justify-content: flex-start;
    }
  }
`;

const themes = new Map<ThemePresetName, MeowtailTheme>();
function getTheme(preset: ThemePresetName): MeowtailTheme {
  let theme = themes.get(preset);
  if (!theme) {
    theme = defineMeowtailTheme({ preset: presets[preset] });
    themes.set(preset, theme);
  }
  return theme;
}

export function mountJobReport({
  preset = "standard",
  scheme = "light",
  density,
  direction = "ltr",
}: MountJobReportOptions = {}) {
  const host = document.getElementById("host")!;
  host.dir = direction;

  let currentPreset = preset;
  let currentScheme = scheme;
  let currentDensity = density ?? presets[preset].defaults.density;

  const themeSheet = document.createElement("style");
  themeSheet.id = "jr-theme-css";
  const layoutSheet = document.createElement("style");
  layoutSheet.id = "jr-layout-css";
  layoutSheet.textContent = layoutCss;
  document.head.append(themeSheet, layoutSheet);

  const applyTheme = () => {
    const theme = getTheme(currentPreset);
    themeSheet.textContent = theme.cssText;
    for (const [name, value] of Object.entries(
      themeAttributes(
        theme,
        standardOptions.select({ scheme: currentScheme, density: currentDensity }),
      ),
    ))
      host.setAttribute(name, value);
  };
  applyTheme();

  const filterAttention = signal(false);
  const filterActive = signal(false);
  const filterProduction = signal(false);
  const filterArchived = signal(false);
  const liveProgress = signal(54);
  const completedCount = signal(4);

  const matchesJob = (job: JobRecord) => {
    const hasStatusFilter = filterAttention.value || filterActive.value || filterArchived.value;
    const statusOk =
      !hasStatusFilter ||
      (filterAttention.value && Boolean(job.attention)) ||
      (filterActive.value && Boolean(job.active));
    const envOk = !filterProduction.value || job.env === "production";
    return statusOk && envOk;
  };

  const visibleCount = derived(() => jobs.filter(matchesJob).length);
  const hasNoMatches = derived(() => visibleCount.value === 0);
  const ringLabel = mapSignal(completedCount, (n) => `${n}/6`);
  const countBadgeText = mapSignal(visibleCount, (n) => `${n} / ${jobs.length}`);
  const liveProgressLabel = mapSignal(liveProgress, (n) => `${n}%`);

  createWebRenderer(createRuntime({ plugins: [createMeowtail()] })).render(
    <Container width="wide">
      <Stack gap="section">
        <header id="overview">
          <div class="jr-header-bar">
            <Stack gap="group">
              <Text variant="eyebrow">Release pipeline</Text>
              <h1>Pipeline #482</h1>
              <Inline gap="group">
                <Badge variant="mono" size="small">
                  rel-482.7
                </Badge>
                <Badge variant="outline" size="small">
                  ci-pipeline
                </Badge>
                <Spinner>Syncing status</Spinner>
              </Inline>
              <nav aria-label="Report sections">
                <Inline gap="section">
                  <Link href="#overview">Overview</Link>
                  <Link href="#jobs">Jobs</Link>
                  <Link href="#artifacts">Artifacts</Link>
                </Inline>
              </nav>
            </Stack>
            <div class="jr-ring-meta">
              <Progress
                shape="ring"
                tone="accent"
                value={completedCount}
                max={jobs.length}
                aria-label="Completed jobs"
              >
                {ringLabel}
              </Progress>
              <Avatar name="Maya Lin" src={avatarDataUri("ML", "#2563eb")} />
            </div>
          </div>
        </header>

        <Card>
          <CardHeader>
            <CardTitle>Jobs</CardTitle>
            <CardDescription>
              Filter pipeline jobs by status or environment. Filters stay active across themes and
              viewport sizes.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <Stack gap="section">
              <Inline gap="group" justify="between">
                <Inline role="group" gap="group" aria-label="Job filters">
                  <Toggle
                    pressed={filterAttention}
                    onPressedChange={(next) => (filterAttention.value = next)}
                  >
                    Attention
                  </Toggle>
                  <Toggle
                    pressed={filterActive}
                    onPressedChange={(next) => (filterActive.value = next)}
                  >
                    Active
                  </Toggle>
                  <Toggle
                    pressed={filterProduction}
                    onPressedChange={(next) => (filterProduction.value = next)}
                  >
                    Production
                  </Toggle>
                  <Toggle
                    pressed={filterArchived}
                    onPressedChange={(next) => (filterArchived.value = next)}
                  >
                    Archived
                  </Toggle>
                  <Toggle defaultPressed={false} disabled>
                    Replay
                  </Toggle>
                </Inline>
                <Badge variant="soft" tone="neutral" size="small" data-testid="visible-count">
                  {countBadgeText}
                </Badge>
              </Inline>

              <Separator />

              <section id="jobs" class="jr-list" aria-label="Job rows">
                {jobs.map((job) => {
                  const isHidden = derived(() => !matchesJob(job));
                  const rowValue = job.id === "4821" ? liveProgress : job.progress;
                  return (
                    <article
                      id={`job-${job.id}`}
                      class="jr-row"
                      data-job-id={job.id}
                      hidden={isHidden}
                    >
                      <div class="jr-job-head">
                        <Link href={`#job-${job.id}`}>{job.title}</Link>
                        <Inline gap="group">
                          <Badge
                            variant="soft"
                            tone={job.env === "production" ? "accent" : "neutral"}
                            size="small"
                          >
                            {job.env}
                          </Badge>
                          <Badge variant="outline" size="small">
                            {job.category}
                          </Badge>
                          <Badge variant="mono" size="small">
                            {job.identifier}
                          </Badge>
                          {job.priority ? (
                            <Badge variant="solid" tone="neutral" size="small">
                              {job.priority}
                            </Badge>
                          ) : null}
                        </Inline>
                      </div>

                      <div class="jr-status-cell">
                        <div class="jr-status-line">
                          <StatusDot
                            variant={job.statusVariant}
                            status={job.status}
                            halo={job.halo}
                          />
                          <Text variant="caption" render={(props) => <span {...props} />}>
                            {job.statusText}
                          </Text>
                        </div>
                        {job.spinnerText ? <Spinner>{job.spinnerText}</Spinner> : null}
                      </div>

                      <div class="jr-progress-cell">
                        <Progress
                          shape="bar"
                          tone={job.progressTone ?? "accent"}
                          value={rowValue}
                          max={100}
                          aria-label={`${job.title} progress`}
                        />
                        <Text
                          variant="caption"
                          className="jr-tabular"
                          render={(props) => <span {...props} />}
                        >
                          {job.id === "4821"
                            ? liveProgressLabel
                            : job.progress === undefined
                              ? "Pending"
                              : `${job.progress}%`}
                        </Text>
                      </div>

                      <div class="jr-owner-cell">
                        <Text
                          variant="caption"
                          className="jr-tabular"
                          render={(props) => <span {...props} />}
                        >
                          {job.duration}
                        </Text>
                        <Avatar name={job.owner} src={job.avatarSrc} size="small" />
                      </div>
                    </article>
                  );
                })}
                <Text
                  variant="secondary"
                  hidden={derived(() => !hasNoMatches.value)}
                  data-testid="empty-jobs"
                >
                  No jobs match the active filters.
                </Text>
              </section>
            </Stack>
          </CardContent>
        </Card>

        <footer id="artifacts">
          <Stack gap="group">
            <Text variant="eyebrow">Artifacts</Text>
            <Inline gap="section">
              <Link href="#job-4821">release-482-eu-west-1-checkout-worker-sbom.spdx.json</Link>
              <Link href="#job-4823">verify-shard-3-trace.log</Link>
            </Inline>
          </Stack>
        </footer>
      </Stack>
    </Container>,
    host,
  );

  Object.assign(window, {
    updateJobReport(next: UpdateJobReportOptions) {
      if (next.preset !== undefined) {
        currentPreset = next.preset;
        if (next.density === undefined) currentDensity = presets[currentPreset].defaults.density;
      }
      if (next.scheme !== undefined) currentScheme = next.scheme;
      if (next.density !== undefined) currentDensity = next.density;
      if (next.direction !== undefined) host.dir = next.direction;
      if (
        next.preset !== undefined ||
        next.scheme !== undefined ||
        next.density !== undefined ||
        next.direction !== undefined
      ) {
        applyTheme();
      }
      if (next.progress !== undefined) liveProgress.value = next.progress;
      if (next.completed !== undefined) completedCount.value = next.completed;
    },
  });
}

Object.assign(window, { mountJobReport });
