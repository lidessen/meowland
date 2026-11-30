import { h } from "meowjsx";
import { defineStory } from "meowbook";
import { Alert, Button, Stack } from "meowtail";
import { AlertTitle, AlertDescription, AlertActions } from "meowtail";
import { Measure } from "./specimen";
export const Alerts = defineStory({
  id: "alert",
  title: "Alert · Outcome and next step",
  group: "Feedback and labels",
  groupOrder: 80,
  component: "Alert",
  variant: "Informational and urgent feedback",
  description:
    "Color conveys semantics; the announced urgency is set independently with priority. These are all local demo messages.",
  covers: ["Alert", "bar", "neutral", "marker", "status", "error"],
  render: () => (
    <Measure width="content">
      <Stack>
        <Alert>
          <AlertTitle>{"Saved on this device only"}</AlertTitle>
          <AlertDescription>
            The current draft has not been published yet; you can keep editing.
          </AlertDescription>
        </Alert>
        <Alert layout="bar" tone="neutral" marker="none">
          <AlertDescription>Kept locally. Nothing is waiting on you.</AlertDescription>
        </Alert>
        <Alert layout="bar" tone="warning">
          <AlertDescription>Last submission unverified; draft kept.</AlertDescription>
          <AlertActions>
            {
              <Button variant="quiet" size="small">
                View receipt
              </Button>
            }
          </AlertActions>
        </Alert>
        <Alert tone="success">
          <AlertTitle>{"Draft saved"}</AlertTitle>
          <AlertDescription>You can continue editing the next time you open it.</AlertDescription>
        </Alert>
        <Alert tone="warning">
          <AlertTitle>{"Connection temporarily interrupted"}</AlertTitle>
          <AlertDescription>
            Your input has been kept; you can send it after the connection recovers.
          </AlertDescription>
        </Alert>
        <Alert priority="assertive" tone="danger">
          <AlertTitle>{"File could not be read"}</AlertTitle>
          <AlertDescription>
            The file may have moved. Select the file again and try again.
          </AlertDescription>
        </Alert>
      </Stack>
    </Measure>
  ),
});
