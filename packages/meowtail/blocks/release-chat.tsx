import { h, type Child } from "meowjsx";
import {
  AppBar,
  AppBarIdentity,
  AppBarStatus,
  ChatFrame,
  AppBarTitle,
  Conversation,
  MessageList,
  PageFrame,
  PageFrameFooter,
  PageFrameHeader,
  Stack,
  Status,
} from "meowtail";
import { uiTokens } from "meowtail/theme";

/** Shared frame for the Atlas 2.4 conversation examples. */
export function ReleaseChatFrame({
  children,
  footer,
  status,
}: {
  children?: Child;
  footer?: Child;
  status?: Child;
}) {
  const inset = { maxWidth: "880px", width: "100%", marginInline: "auto" };
  return (
    <ChatFrame style={{ height: "100%" }}>
      <PageFrame variant="workspace" scrollOwner="content">
        <PageFrameHeader>
          <AppBar>
            <AppBarIdentity>
              <AppBarTitle>Atlas 2.4 release notes</AppBarTitle>
              <AppBarStatus>{status ?? <Status status="success">Ready</Status>}</AppBarStatus>
            </AppBarIdentity>
          </AppBar>
        </PageFrameHeader>
        {footer ? (
          <PageFrameFooter>
            <div style={inset}>{footer}</div>
          </PageFrameFooter>
        ) : null}
        <Conversation latestPlacement="below" labels={{ viewport: "Release notes conversation" }}>
          <MessageList aria-label="Release notes messages">
            <Stack
              gap="section"
              style={{ ...inset, paddingInline: String(uiTokens.space.insetInline) }}
            >
              {children}
            </Stack>
          </MessageList>
        </Conversation>
      </PageFrame>
    </ChatFrame>
  );
}
