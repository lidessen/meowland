import { h, type Child } from "meowjsx";
import {
  Alert,
  AppBar,
  Button,
  PageFrame,
  AppBarIdentity,
  AppBarTitle,
  AppBarStatus,
  AppBarActions,
  PageFrameHeader,
  PageFrameNotice,
  PageFrameFooter,
} from "meowtail";
import {
  Conversation,
  Message,
  MessageList,
  MessageListDate,
  ChatStatus,
  ComposerPanel,
  PromptInputHint,
  PromptInputSubmitContent,
} from "meowtail/chat";
import { Icon } from "meowtail/icons";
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
              <Button variant="quiet" size="icon" aria-label="Conversation actions">
                <Icon name="menu" />
              </Button>,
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
          <PromptInputHint id="mobile-composer-hint">
            Enter for a new line · Use Send to submit
          </PromptInputHint>
          <PromptInputSubmitContent>
            <Icon name="arrow-up" />
          </PromptInputSubmitContent>

          <Button variant="quiet" size="icon" aria-label="Add">
            <Icon name="plus" />
          </Button>
        </ComposerPanel>
      </PageFrameFooter>

      <Conversation labels={{ viewport: "Conversation" }}>
        <MessageList aria-label="Messages">
          <MessageListDate>Today 20:40</MessageListDate>
          <Message role="assistant" author="Assistant" timestamp="20:40">
            <p>
              You do not have to clear the desk completely. Keep a small “in progress” area so
              things have a fixed home without having to dig them out every time.
            </p>
            <p>
              Leave a book-sized area on the other side of your dominant hand for the two or three
              books you are reading; keep the cable you are using in place and tuck the extra length
              behind the desk.
            </p>
          </Message>
          <Message role="user" author="You" timestamp="20:41">
            <p>
              A few more conditions: the desk is by the window and gets afternoon sun; I want my
              usual pen, headphones and two current books within reach.
            </p>
          </Message>
          <Message role="assistant" author="Assistant" timestamp="20:42">
            <p>
              That works. Keep the window side for the pen, headphones and those two books; split
              cables into “in use / spare / archive” in three places.
            </p>
          </Message>
        </MessageList>
      </Conversation>
    </PageFrame>
  );
}
