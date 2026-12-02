import { h, type Child } from "meowjsx";
import {
  Alert,
  AppBar,
  Button,
  ChatConversation,
  ChatMessage,
  ChatMessageList,
  ChatMessageListDate,
  ChatStatus,
  ComposerPanel,
  Icon,
  IconButton,
  PageFrame,
  AppBarIdentity,
  AppBarTitle,
  AppBarStatus,
  AppBarActions,
  PageFrameHeader,
  PageFrameNotice,
  PageFrameFooter,
  ChatComposerHint,
  ChatComposerSubmitContent,
} from "meowtail";
import { AlertDescription, AlertActions } from "meowtail";

/**
 * Author scene: the page is a PageFrame with slots. No style/className is used
 * here; the bar, alert, scroll body, composer panel and primitives own layout.
 */
export function MobilePage(): Child {
  return (
    <PageFrame variant="workspace">
      <PageFrameHeader>
        <AppBar>
          <AppBarIdentity>
            <AppBarTitle>{"Studio MacBook"}</AppBarTitle>
            <AppBarStatus>
              <ChatStatus presence="waiting">Offline · Draft saved</ChatStatus>
            </AppBarStatus>
          </AppBarIdentity>
          <AppBarActions>
            {[
              <Button variant="quiet" size="small">
                Reconnect
              </Button>,
              <IconButton aria-label="Conversation actions">
                <Icon name="menu" />
              </IconButton>,
            ]}
          </AppBarActions>
        </AppBar>
      </PageFrameHeader>
      <PageFrameNotice>
        <Alert layout="bar" tone="warning">
          <AlertDescription>Last submission unverified; draft kept.</AlertDescription>
          <AlertActions>
            <Button variant="quiet" size="small">
              View receipt
            </Button>
          </AlertActions>
        </Alert>
      </PageFrameNotice>
      <PageFrameFooter>
        <ComposerPanel
          labels={{ input: "Message", submit: "Send message" }}
          placeholder="Type a message"
        >
          <ChatComposerHint id="mobile-composer-hint">
            Enter for a new line · Use Send to submit
          </ChatComposerHint>
          <ChatComposerSubmitContent>
            <Icon name="arrow-up" />
          </ChatComposerSubmitContent>

          <IconButton aria-label="Add">
            <Icon name="plus" />
          </IconButton>
        </ComposerPanel>
      </PageFrameFooter>

      <ChatConversation labels={{ viewport: "Conversation" }}>
        <ChatMessageList aria-label="Messages">
          <ChatMessageListDate>Today 20:40</ChatMessageListDate>
          <ChatMessage role="assistant" author="Assistant" timestamp="20:40">
            <p>
              You do not have to clear the desk completely. Keep a small “in progress” area so
              things have a fixed home without having to dig them out every time.
            </p>
            <p>
              Leave a book-sized area on the other side of your dominant hand for the two or three
              books you are reading; keep the cable you are using in place and tuck the extra length
              behind the desk.
            </p>
          </ChatMessage>
          <ChatMessage role="user" author="You" timestamp="20:41">
            <p>
              A few more conditions: the desk is by the window and gets afternoon sun; I want my
              usual pen, headphones and two current books within reach.
            </p>
          </ChatMessage>
          <ChatMessage role="assistant" author="Assistant" timestamp="20:42">
            <p>
              That works. Keep the window side for the pen, headphones and those two books; split
              cables into “in use / spare / archive” in three places.
            </p>
          </ChatMessage>
        </ChatMessageList>
      </ChatConversation>
    </PageFrame>
  );
}
