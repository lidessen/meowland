import { Fragment, h, type Child } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import {
  AppBar,
  AppBarActions,
  AppBarIdentity,
  AppBarTitle,
  Button,
  Inline,
  LayoutItem,
  PageFrame,
  PageFrameFooter,
  Separator,
  Stack,
} from "meowtail";
import { ChatFrame, Conversation, MessageList, MessageListContent } from "meowtail/chat";
import { Icon } from "meowtail/icons";
import { chatTokens, uiTokens } from "meowtail/theme";

/** The transcript and the optional document keep their own scroll position and drafts. */
export function ReleaseChatFrame({
  children,
  footer,
  status,
  document,
}: {
  children?: Child;
  footer?: Child;
  status: Child;
  document?: Child;
}) {
  const compact = signal(true);
  const split = signal(true);
  const reading = signal(false);
  const open = derived(() => Boolean(document) && (compact.value ? reading.value : split.value));
  const hideChat = derived(() => compact.value && open.value);
  // The log and composer share one reading edge, including at the split threshold.
  const gutter = { paddingInline: String(uiTokens.space.insetInline) };
  const column = { maxWidth: String(chatTokens.listMaxWidth), width: "100%", marginInline: "auto" };
  let pane: HTMLElement | undefined;
  const watch = (root: HTMLElement) => {
    const view = root.ownerDocument.defaultView;
    if (!document || !view?.ResizeObserver) return;
    const observer = new view.ResizeObserver(([entry]) => {
      if (!entry) return;
      const narrow = entry.contentRect.width < 840;
      if (narrow && !compact.value) {
        reading.value = pane?.contains(root.ownerDocument.activeElement) ?? false;
      } else if (!narrow && compact.value && reading.value) {
        split.value = true;
      }
      compact.value = narrow;
    });
    observer.observe(root);
    return () => observer.disconnect();
  };
  return (
    <ChatFrame style={{ height: "100%" }}>
      <Stack gap="none" style={{ height: "100%" }} ref={watch}>
        <AppBar surface="none">
          <AppBarIdentity>
            <AppBarTitle>
              {derived(() => (document && compact.value ? "Atlas 2.4" : "Atlas 2.4 release notes"))}
            </AppBarTitle>
          </AppBarIdentity>
          <AppBarActions>
            <div hidden={document ? compact : false}>{status}</div>
            {document ? (
              <Button
                size="small"
                variant="quiet"
                aria-expanded={derived(() => String(open.value))}
                onClick={() => {
                  const visible = compact.value ? reading : split;
                  visible.value = !visible.value;
                }}
              >
                <span hidden={hideChat}>
                  <Icon name="file-text" size={14} />
                </span>
                <span hidden={derived(() => !hideChat.value)}>
                  <Icon name="message-square" size={14} />
                </span>
                {derived(() => (hideChat.value ? "Chat" : open.value ? "Hide draft" : "Draft"))}
              </Button>
            ) : null}
          </AppBarActions>
        </AppBar>
        <Separator />
        <Inline align="stretch" wrap={false} gap="none" style={{ flex: "1 1 0" }}>
          <LayoutItem grow basis={0} hidden={hideChat}>
            <PageFrame variant="workspace" scrollOwner="content">
              {footer ? (
                <PageFrameFooter style={gutter}>
                  <div style={column}>{footer}</div>
                </PageFrameFooter>
              ) : null}
              <Conversation
                latestPlacement="below"
                labels={{ viewport: "Release notes conversation" }}
              >
                <MessageList style={gutter} aria-label="Release notes messages">
                  <MessageListContent>{children}</MessageListContent>
                </MessageList>
              </Conversation>
            </PageFrame>
          </LayoutItem>
          {document ? (
            <Fragment>
              <Separator
                orientation="vertical"
                hidden={derived(() => compact.value || !open.value)}
              />
              <LayoutItem
                basis={0}
                grow
                hidden={derived(() => !open.value)}
                ref={(node: HTMLElement) => {
                  pane = node;
                }}
              >
                {document}
              </LayoutItem>
            </Fragment>
          ) : null}
        </Inline>
      </Stack>
    </ChatFrame>
  );
}
