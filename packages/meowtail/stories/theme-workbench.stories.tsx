import { h } from "meowjsx";
import { defineStory } from "meowbook";
import {
  Button,
  Card,
  CardContent,
  CardHeader,
  CardTitle,
  Container,
  Field,
  FieldControl,
  FieldLabel,
  Grid,
  Inline,
  Input,
  PageHeader,
  Progress,
  Stack,
} from "meowtail";
import { Terminal } from "meowtail/content";
import { PageHeaderCopy, PageHeaderTitle, PageHeaderDescription } from "meowtail";
import { uiTokens } from "meowtail/theme";

export const ThemeWorkbench = defineStory({
  id: "theme-workbench",
  title: "Theme Workbench · Form and metric cards",
  group: "Composition examples",
  groupOrder: 110,
  description:
    "The same form and metric cards under any theme, without product artwork or altered components.",
  covers: ["button variants", "card surfaces", "decorative marker roles", "progress"],
  render: () => (
    <Container width="wide">
      <Stack gap="panel">
        <PageHeader>
          <PageHeaderCopy>
            <PageHeaderTitle>{"Project workspace"}</PageHeaderTitle>
            <PageHeaderDescription>
              {"Set up a form or inspect the latest activity."}
            </PageHeaderDescription>
          </PageHeaderCopy>
        </PageHeader>
        <Grid minColumnWidth="normal">
          <Card>
            <CardHeader>
              <CardTitle>Survey draft</CardTitle>
            </CardHeader>
            <CardContent>
              <Field>
                <FieldLabel>Survey title</FieldLabel>
                <FieldControl>
                  <Input id="workbench-title" defaultValue="Getting started" />
                </FieldControl>
              </Field>
              <Inline wrap>
                <Button>Save draft</Button>
                <Button variant="outline">Preview</Button>
                <Button tone="danger">Discard</Button>
              </Inline>
            </CardContent>
          </Card>
          <Card>
            <CardHeader>
              <CardTitle>Response quota</CardTitle>
            </CardHeader>
            <CardContent>
              <div>
                <strong>72 / 100</strong> responses
              </div>
              <Progress aria-label="Responses used" max={100} value={72} />
              <div>Resets at the start of next month.</div>
            </CardContent>
          </Card>
        </Grid>
        <Inline gap="group" aria-hidden="true">
          {[uiTokens.marker.blue, uiTokens.marker.ochre, uiTokens.marker.coral].map((color) => (
            <span
              style={{
                width: String(uiTokens.icon.large),
                height: String(uiTokens.icon.large),
                borderRadius: String(uiTokens.radius.full),
                border: `${uiTokens.line.width} solid ${uiTokens.line.edge}`,
                backgroundColor: String(color),
              }}
            />
          ))}
        </Inline>
      </Stack>
    </Container>
  ),
});

export const DeveloperTerminalTheme = defineStory({
  id: "developer-terminal-theme",
  title: "Developer Terminal · Install and run receipts",
  group: "Composition examples",
  groupOrder: 110,
  description: "A command preview and a failed integration check on the same terminal component.",
  covers: ["terminal palette", "ANSI spans", "exit status", "clipboard"],
  render: () => (
    <Container width="content">
      <Stack gap="panel">
        <PageHeader>
          <PageHeaderCopy>
            <PageHeaderTitle>{"Developer setup"}</PageHeaderTitle>
            <PageHeaderDescription>
              {"Install the local tools, then check the project configuration."}
            </PageHeaderDescription>
          </PageHeaderCopy>
        </PageHeader>
        <Terminal
          command="bun install"
          exitCode={0}
          output={"\u001b[32mInstalled\u001b[0m 14 packages\n"}
        />
        <Terminal
          command="bun run verify"
          cwd="workspace"
          exitCode={1}
          output={
            "\u001b[35mproject-config\u001b[0m\n\u001b[31mMissing required setting\u001b[0m\n"
          }
        />
      </Stack>
    </Container>
  ),
});
