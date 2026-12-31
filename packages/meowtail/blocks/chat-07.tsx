import { h } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  Button,
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogHeaderIdentity,
  DialogHeaderTitle,
  DialogPanel,
  DialogTitle,
  Inline,
  PageFrameHeader,
  Stack,
  Status,
  Text,
  Textarea,
} from "meowtail";
import { Message } from "meowtail/chat";
import { ReleaseChatFrame } from "./release-chat";

type Decision = "approve" | "changes";

/** A local decision draft, confirmation and immutable receipt. */
export function Chat07() {
  const decision = signal<Decision | undefined>(undefined);
  const comment = signal("");
  const open = signal(false);
  const receipt = signal<{ decision: Decision; comment: string } | undefined>(undefined);
  return (
    <ReleaseChatFrame
      status={
        <Status status={derived(() => (receipt.value ? "success" : "waiting"))}>
          {derived(() => (receipt.value ? "Decision recorded" : "Awaiting review"))}
        </Status>
      }
    >
      <Message role="user" author="You" timestamp="10:21">
        <Text>Prepare the Atlas 2.4 notes for review.</Text>
      </Message>
      <Message role="assistant" author="Assistant" timestamp="10:22" surface="none">
        <Stack gap="section">
          <Text>
            The draft is ready for your decision. The permission change is included in the proposed
            release notes.
          </Text>
          <Stack gap="group">
            <Text variant="label">Proposed release notes</Text>
            <Text>
              Atlas 2.4 improves workspace search and CSV exports. Shared views now use updated
              permissions.
            </Text>
            <Text variant="caption">
              Audience: Atlas customers · Destination: release notes · Version: 2.4
            </Text>
          </Stack>
          <div hidden={derived(() => receipt.value !== undefined)}>
            <Stack gap="section">
              <Text variant="label">Your decision</Text>
              <Inline gap="group" role="group" aria-label="Release decision">
                <Button
                  variant={derived(() => (decision.value === "approve" ? "soft" : "outline"))}
                  aria-pressed={derived(() => String(decision.value === "approve"))}
                  onClick={() => {
                    decision.value = "approve";
                  }}
                >
                  Approve
                </Button>
                <Button
                  variant={derived(() => (decision.value === "changes" ? "soft" : "outline"))}
                  aria-pressed={derived(() => String(decision.value === "changes"))}
                  onClick={() => {
                    decision.value = "changes";
                  }}
                >
                  Request changes
                </Button>
              </Inline>
              <Stack gap="group">
                <Text
                  variant="label"
                  render={(props) => <label {...props} for="atlas-review-comment" />}
                >
                  Review comment
                </Text>
                <Textarea
                  id="atlas-review-comment"
                  rows={3}
                  placeholder="Add an optional note"
                  value={comment}
                  onValueChange={(value) => {
                    comment.value = value;
                  }}
                />
              </Stack>
              <Inline>
                <Button
                  disabled={derived(() => !decision.value)}
                  onClick={() => {
                    open.value = true;
                  }}
                >
                  Review decision
                </Button>
              </Inline>
            </Stack>
          </div>
          <div hidden={derived(() => receipt.value === undefined)} aria-live="polite">
            <Stack gap="group">
              <Status status="success">Decision recorded</Status>
              <Text variant="label">
                {derived(() =>
                  receipt.value?.decision === "approve" ? "Approved" : "Changes requested",
                )}
              </Text>
              <Text>{derived(() => receipt.value?.comment || "No comment provided.")}</Text>
              <Text variant="caption">Saved to this draft. Publishing is a separate step.</Text>
            </Stack>
          </div>
        </Stack>
      </Message>
      <Dialog
        open={open}
        onOpenChange={(value) => {
          open.value = value;
        }}
      >
        <DialogContent keepMounted>
          <DialogPanel>
            <PageFrameHeader>
              <DialogHeader>
                <DialogHeaderIdentity>
                  <DialogTitle render={(part) => <DialogHeaderTitle {...part} />}>
                    Confirm decision
                  </DialogTitle>
                  <DialogDescription>
                    {derived(() =>
                      decision.value === "approve"
                        ? "Approve the Atlas 2.4 release notes?"
                        : "Request changes to the Atlas 2.4 release notes?",
                    )}
                  </DialogDescription>
                </DialogHeaderIdentity>
              </DialogHeader>
            </PageFrameHeader>
            <Text>{derived(() => comment.value.trim() || "No comment added.")}</Text>
            <DialogFooter>
              <Button
                variant="quiet"
                onClick={() => {
                  open.value = false;
                }}
              >
                Cancel
              </Button>
              <Button
                onClick={() => {
                  if (!decision.value) return;
                  receipt.value = { decision: decision.value, comment: comment.value.trim() };
                  open.value = false;
                }}
              >
                Confirm decision
              </Button>
            </DialogFooter>
          </DialogPanel>
        </DialogContent>
      </Dialog>
    </ReleaseChatFrame>
  );
}
