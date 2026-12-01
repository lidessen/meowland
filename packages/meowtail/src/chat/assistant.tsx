import { composePartRef, h, keyed, type Child, type Context } from "meowjsx";
import { derived, signal, unwrap, type Signal } from "meowjsx/signal";
// Fragment is required by the classic JSX transform for header actions.
// eslint-disable-next-line no-unused-vars
import { Fragment } from "meowjsx";
import { PageFrame, PageFrameHeader } from "../components/page-frame";
import {
  ScrollArea,
  ScrollAreaContent,
  ScrollAreaViewport,
  createScrollAreaController,
} from "../components/scroll-area";
import { configureScrollAreaForChat } from "../internal/scroll-area";
import { attachExistingScrollArea } from "../internal/existing-scroll-area";
import { Button } from "../components/button";
import {
  WorkCard,
  WorkCardIcon,
  WorkCardCopy,
  WorkCardTitle,
  WorkCardStatus,
  WorkCardStatusLabel,
  WorkCardDetail,
  WorkCardAction,
} from "../components/work-card";
import { StatusDot } from "../components/status-dot";
import { Dialog, DialogContent } from "../components/dialog";
import { ChatHeader, ChatHeaderActions, ChatHeaderControls } from "./header";
import { ChatMessageList } from "./message-list";
import { AssistantComposer, type AssistantComposerBinding } from "./assistant-composer";
import { bindAssistantViewController } from "./assistant-controller";
import { bindAgentActions } from "../internal/agent-actions";
import { AssistantMessageView, AssistantSteps } from "./assistant-content";
import { AssistantQuestionView } from "./assistant-question";
import { AssistantMarkdown } from "./assistant-markdown";
import { assistantScroll } from "./assistant-scroll";
import { IconButton } from "../components/icon-button";
import { Icon } from "../icons/icon";
import {
  assistantCopy as defaultAssistantCopy,
  type AssistantViewProps,
  type AssistantWork,
} from "./assistant-types";

function AssistantWorkRow({
  value,
  actionLabel,
  onOpen,
}: {
  value: Signal<AssistantWork>;
  actionLabel: Child;
  onOpen: (id: string, button: HTMLElement) => void;
}) {
  return (
    <WorkCard
      status={derived(() => value.value.status ?? "unknown")}
      onClick={(event: MouseEvent) => onOpen(value.value.id, event.currentTarget as HTMLElement)}
    >
      <WorkCardIcon />
      <WorkCardCopy>
        <WorkCardTitle>{derived(() => value.value.title)}</WorkCardTitle>
        <WorkCardStatus>
          <WorkCardStatusLabel>{derived(() => value.value.statusText)}</WorkCardStatusLabel>
          <WorkCardDetail>
            {derived(() =>
              [value.value.executionText, value.value.replyText].filter(Boolean).join(" · "),
            )}
          </WorkCardDetail>
        </WorkCardStatus>
      </WorkCardCopy>
      <WorkCardAction>{actionLabel}</WorkCardAction>
    </WorkCard>
  );
}
AssistantWorkRow.meta = { name: "assistant-work-row", parts: ["root"] } as const;

function AssistantWorkDetail(
  { value, options }: { value: Signal<AssistantWork | undefined>; options: AssistantViewProps },
  context: Context<typeof AssistantWorkDetail>,
) {
  const assistantCopy = derived(() => ({ ...defaultAssistantCopy, ...unwrap(options.labels) }));
  const hidden = derived(() => value.value?.readState === "unavailable");
  const feedback = derived(() => {
    const work = value.value;
    return (
      work?.feedback ||
      (work?.readState === "unavailable"
        ? assistantCopy.value.workUnavailable
        : work?.readState === "loading"
          ? assistantCopy.value.workLoading
          : work?.readState === "error"
            ? assistantCopy.value.workError
            : "")
    );
  });
  const detail = (
    <AssistantMarkdown
      text={derived(() =>
        value.value?.readState === "unavailable"
          ? ""
          : (value.value?.detail ?? value.value?.summary ?? ""),
      )}
    />
  );
  const custom = options.renderWorkDetail
    ? derived(() =>
        value.value && value.value.readState !== "unavailable"
          ? (options.renderWorkDetail!(value.value) ?? detail)
          : null,
      )
    : detail;
  const parts = context.parts;
  return (
    <section ref={parts.root}>
      <p role="status" hidden={derived(() => !feedback.value)} ref={parts.feedback}>
        {feedback}
      </p>
      <div hidden={hidden} ref={parts.facts}>
        <h3>{derived(() => value.value?.title ?? "")}</h3>
        <p>
          <StatusDot status={derived(() => value.value?.status ?? "unknown")} />{" "}
          {derived(() => value.value?.statusText ?? "")}
        </p>
        <p>{derived(() => value.value?.executionText ?? "")}</p>
        <p>{derived(() => value.value?.replyText ?? "")}</p>
        {custom}
        <AssistantSteps steps={derived(() => value.value?.steps ?? [])} />
      </div>
      {options.onRefreshWork ? (
        <Button
          variant="outline"
          size="small"
          onClick={() => {
            if (value.value) options.onRefreshWork!(value.value.id);
          }}
        >
          {derived(() => assistantCopy.value.refresh)}
        </Button>
      ) : null}
    </section>
  );
}
AssistantWorkDetail.meta = {
  name: "assistant-work-detail",
  parts: ["root", "feedback", "facts"],
} as const;

/**
 * A complete default Assistant surface. Data, permissions, network and business lifetime stay with the host.
 * @keyboardFrom AssistantComposer
 * @keyboard Escape | From the history or composer, close the open history panel and return focus to its button.
 */
export function AssistantView(options: AssistantViewProps, context: Context<typeof AssistantView>) {
  const assistantCopy = derived(() => ({ ...defaultAssistantCopy, ...unwrap(options.labels) }));
  const messages = derived(() => unwrap(options.messages));
  const work = derived(() => unwrap(options.work ?? []));
  const questions = derived(() => unwrap(options.questions ?? []));
  const activity = derived(() => unwrap(options.activity));
  const panelOpen = signal(false);
  const selected = signal("");
  const selectedWork = derived(() => work.value.find((item) => item.id === selected.value));
  const latestHidden = signal(true);
  const scrollController = createScrollAreaController();
  configureScrollAreaForChat(
    scrollController,
    () => {
      latestHidden.value = scrollController.isAtEnd();
    },
    { deferInitialPlacement: true },
  );
  const historyOpen = signal(false);
  const asked = derived(() =>
    messages.value.flatMap((message) => {
      if (message.role !== "user") return [];
      const text = message.parts
        .flatMap((part) => (part.kind === "text" ? [part.text] : []))
        .join(" ")
        .trim();
      return text ? [{ id: message.id, text }] : [];
    }),
  );
  const historyEnabled = options.history !== false;
  const historyId = options.id ? `${options.id}-history` : undefined;
  let historyList: HTMLElement | undefined;
  let historyTrigger: HTMLElement | undefined;
  const closeHistory = (restoreFocus = true) => {
    if (!historyOpen.value) return;
    historyOpen.value = false;
    if (restoreFocus)
      queueMicrotask(() => {
        if (!disposed && historyTrigger?.isConnected) historyTrigger.focus({ preventScroll: true });
      });
  };
  const jumpTo = (id: string) => {
    closeHistory(false);
    scroll?.reveal(id);
  };
  const bodyHidden = derived(() => !!selected.value);
  const detailHidden = derived(() => !selected.value);
  let content: HTMLElement | undefined;
  let scroll: ReturnType<typeof assistantScroll> | undefined;
  let dialog: HTMLDialogElement | undefined;
  let root: HTMLElement | undefined;
  let activityTrigger: HTMLElement | undefined;
  let detailOpener: HTMLElement | undefined;
  const compact = signal(false);
  let disposed = false;
  const close = () => {
    panelOpen.value = false;
    queueMicrotask(() => {
      if (!disposed && !panelOpen.value && activityTrigger?.isConnected)
        activityTrigger.focus({ preventScroll: true });
    });
  };
  const back = () => {
    selected.value = "";
    const opener = detailOpener;
    queueMicrotask(() => {
      if (!disposed && !selected.value && opener?.isConnected)
        opener.focus({ preventScroll: true });
    });
  };
  const syncDialog = () => {
    compact.value = !!root && root.clientWidth < 760;
  };
  context.effect(() => {
    if (selected.value && !selectedWork.value) selected.value = "";
  });
  context.onCleanup(() => {
    disposed = true;
    scroll?.dispose();
  });
  let composer: AssistantComposerBinding | undefined;
  if (options.controller)
    context.onCleanup(
      bindAssistantViewController(options.controller, {
        getDraft: () => composer?.getDraft() ?? { text: "", attachments: [] },
        setDraft: (draft, request, source) => composer?.setDraft(draft, request, source) ?? false,
        getModel: () => composer?.getModel() ?? null,
        setModel: (value, request, source) => composer?.setModel(value, request, source) ?? false,
        getReasoning: () => composer?.getReasoning() ?? null,
        setReasoning: (value, request, source) =>
          composer?.setReasoning(value, request, source) ?? false,
        focus: () => composer?.focus() ?? false,
        scrollToEnd: () => scrollController.scrollToEnd(),
      }),
    );

  const transcript = keyed(
    messages,
    (message) => message.id,
    (value) => (
      <AssistantMessageView
        value={value}
        renderPart={options.renderPart}
        onToolAction={options.onToolAction}
        onMessageAction={options.onMessageAction}
        labels={assistantCopy}
      />
    ),
  );
  const parts = context.parts;
  const messagesRegion = (
    <ScrollArea
      stickToEnd
      controller={scrollController}
      ref={composePartRef(parts.messages)}
      render={(bindings) => <section {...bindings} />}
    >
      <ScrollAreaViewport
        role="region"
        aria-label={derived(() => assistantCopy.value.messages)}
        tabIndex={0}
        ref={[
          composePartRef(parts.viewport),
          (element: HTMLElement) => {
            queueMicrotask(() => {
              if (disposed || !content) return;
              scroll = assistantScroll(element, content, scrollController, (latest) => {
                latestHidden.value = latest;
              });
              let queued = false;
              const stop = messages.subscribe(() => {
                if (!queued) {
                  queued = true;
                  queueMicrotask(() => {
                    queued = false;
                    if (!disposed) scroll?.afterUpdate();
                  });
                }
              });
              context.onCleanup(stop);
            });
          },
        ]}
      >
        <ScrollAreaContent
          ref={[
            composePartRef(parts.content),
            (element: HTMLElement) => {
              content = element;
            },
          ]}
        >
          {options.onLoadOlder ? (
            <Button
              variant="quiet"
              size="small"
              disabled={options.loadingOlder}
              onClick={() => {
                scroll?.beforeUpdate();
                options.onLoadOlder!();
              }}
            >
              {derived(() => assistantCopy.value.older)}
            </Button>
          ) : null}
          <p
            role="status"
            hidden={derived(() => unwrap(options.readState ?? "ready") === "ready")}
            ref={parts.feedback}
          >
            {derived(
              () =>
                unwrap(options.readFeedback ?? "") ||
                (unwrap(options.readState ?? "ready") === "loading"
                  ? assistantCopy.value.loading
                  : assistantCopy.value.readError),
            )}
          </p>
          <div
            hidden={derived(
              () => messages.value.length > 0 || unwrap(options.readState ?? "ready") !== "ready",
            )}
            ref={parts.empty}
          >
            <h2>{derived(() => assistantCopy.value.empty)}</h2>
            <p>{derived(() => assistantCopy.value.emptyDescription)}</p>
          </div>
          <ChatMessageList
            ariaLabel={derived(() => assistantCopy.value.messages) as unknown as string}
          >
            {transcript}
          </ChatMessageList>
        </ScrollAreaContent>
      </ScrollAreaViewport>
      <div hidden={latestHidden} ref={parts.latest}>
        <Button variant="outline" size="small" onClick={() => scroll?.latest()}>
          {derived(() => assistantCopy.value.latest)}
        </Button>
      </div>
      {historyEnabled ? (
        <nav
          id={historyId}
          aria-label={derived(() => assistantCopy.value.history)}
          ref={[
            parts.history,
            (element: HTMLElement) => {
              historyList = element;
            },
            attachExistingScrollArea,
          ]}
          data-open={derived(() => (historyOpen.value ? "" : undefined))}
          inert={derived(() => !historyOpen.value)}
          onClick={(event: MouseEvent) => {
            if (event.target === event.currentTarget) closeHistory();
          }}
          onKeyDown={(event: KeyboardEvent) => {
            if (event.key === "Escape") {
              event.preventDefault();
              closeHistory();
            }
          }}
        >
          <ol>
            {keyed(
              asked,
              (item) => item.id,
              (item) => (
                <li>
                  <button
                    type="button"
                    onClick={() => jumpTo(item.value.id)}
                    ref={parts.historyItem}
                  >
                    {derived(() => item.value.text)}
                  </button>
                </li>
              ),
            )}
          </ol>
        </nav>
      ) : null}
    </ScrollArea>
  );
  const activityList = (
    <div hidden={bodyHidden} ref={[parts.activityBody, attachExistingScrollArea]}>
      <section ref={parts.section}>
        <h3>{derived(() => assistantCopy.value.current)}</h3>
        <p ref={parts.status}>
          <StatusDot status={derived(() => activity.value?.status ?? "idle")} />
          {derived(() => activity.value?.statusText ?? assistantCopy.value.noActivity)}
        </p>
        <strong>{derived(() => activity.value?.title ?? "")}</strong>
        <p>{derived(() => activity.value?.description ?? "")}</p>
        <AssistantSteps steps={derived(() => activity.value?.steps ?? [])} />
      </section>
      <section ref={parts.section}>
        <h3>{derived(() => assistantCopy.value.background)}</h3>
        <p hidden={derived(() => work.value.length > 0)}>
          {derived(() => assistantCopy.value.noWork)}
        </p>
        {keyed(
          work,
          (item) => item.id,
          (value) => (
            <AssistantWorkRow
              value={value}
              actionLabel={derived(() => assistantCopy.value.details)}
              onOpen={(id: string, button: HTMLElement) => {
                detailOpener = button;
                selected.value = id;
                queueMicrotask(() => {
                  if (!disposed && panelOpen.value && selected.value === id)
                    dialog?.querySelector<HTMLElement>("[data-assistant-back]")?.focus();
                });
              }}
            />
          ),
        )}
      </section>
      <section hidden={derived(() => questions.value.length === 0)} ref={parts.section}>
        <h3>{derived(() => assistantCopy.value.questions)}</h3>
        {keyed(
          questions,
          (question) => question.id,
          (value) => (
            <AssistantQuestionView
              value={value}
              labels={unwrap(options.labels)}
              onAnswer={options.onAnswer}
              onDismiss={options.onDismissQuestion}
            />
          ),
        )}
      </section>
    </div>
  );
  const activityPanel = (
    <Dialog
      data-assistant-dialog
      open={panelOpen}
      modal={compact}
      onOpenChange={(next) => {
        if (!next) close();
      }}
    >
      <DialogContent
        keepMounted
        aria-label={derived(() => assistantCopy.value.activity)}
        data-assistant-panel
        ref={(element: HTMLDialogElement) => {
          dialog = element;
          return () => {
            if (dialog === element) dialog = undefined;
          };
        }}
      >
        <header ref={parts.activityHeader}>
          <Button
            variant="quiet"
            size="small"
            data-assistant-back
            hidden={detailHidden}
            onClick={back}
          >
            {derived(() => assistantCopy.value.back)}
          </Button>
          <h2>{derived(() => assistantCopy.value.activity)}</h2>
          <Button
            variant="quiet"
            size="small"
            onClick={close}
            aria-label={derived(() => assistantCopy.value.close)}
          >
            ×
          </Button>
        </header>
        {activityList}
        <div hidden={detailHidden} ref={[parts.workDetail, attachExistingScrollArea]}>
          <AssistantWorkDetail value={selectedWork} options={options} />
        </div>
      </DialogContent>
    </Dialog>
  );
  const rootRef = (element: HTMLElement) => {
    root = element;
    const observer = new ResizeObserver(syncDialog);
    observer.observe(element);
    const revoke = bindAgentActions(element, parts.root, {
      setModel: (value) =>
        typeof value === "string" && (composer?.setModel(value, undefined, "agent") ?? false),
      setReasoning: (value) =>
        typeof value === "string" && (composer?.setReasoning(value, undefined, "agent") ?? false),
      focus: () => composer?.focus() ?? false,
    });
    return () => {
      revoke?.();
      observer.disconnect();
      root = undefined;
    };
  };
  return (
    <section
      id={options.id}
      style={options.style}
      aria-label={options["aria-label"]}
      className={options.className}
      data-activity-open={derived(() => String(panelOpen.value))}
      data-history-open={derived(() => String(historyOpen.value))}
      ref={[parts.root, rootRef, options.ref]}
    >
      <PageFrame variant="workspace">
        <PageFrameHeader>
          <ChatHeader
            title={(options.title ?? derived(() => assistantCopy.value.title)) as unknown as string}
            description={options.description}
          >
            <ChatHeaderControls>
              <ChatHeaderActions>
                {
                  <>
                    {options.headerActions}
                    <Button
                      variant="quiet"
                      size="small"
                      aria-expanded={derived(() => String(panelOpen.value))}
                      ref={(element: HTMLElement) => {
                        activityTrigger = element;
                      }}
                      onClick={() => {
                        panelOpen.value = !panelOpen.value;
                      }}
                    >
                      {derived(() => assistantCopy.value.activity)}
                    </Button>
                  </>
                }
              </ChatHeaderActions>
            </ChatHeaderControls>
          </ChatHeader>
        </PageFrameHeader>
        <div ref={parts.layout}>
          {messagesRegion}
          <div
            ref={parts.composer}
            onKeyDown={(event: KeyboardEvent) => {
              if (event.key === "Escape" && historyOpen.value) {
                event.preventDefault();
                closeHistory();
              }
            }}
          >
            <AssistantComposer
              options={options}
              bind={(binding) => {
                composer = binding;
              }}
            >
              {historyEnabled ? (
                <span hidden={derived(() => asked.value.length === 0)} ref={parts.historyTrigger}>
                  <IconButton
                    aria-label={derived(() =>
                      historyOpen.value
                        ? assistantCopy.value.closeHistory
                        : assistantCopy.value.history,
                    )}
                    aria-expanded={derived(() => String(historyOpen.value))}
                    aria-controls={historyId}
                    ref={(element: HTMLElement) => {
                      historyTrigger = element;
                    }}
                    onClick={() => {
                      historyOpen.value = !historyOpen.value;
                      if (historyOpen.value)
                        queueMicrotask(() => {
                          if (disposed) return;
                          const items = historyList?.querySelectorAll<HTMLElement>("button");
                          if (historyList) historyList.scrollTop = historyList.scrollHeight;
                          items?.[items.length - 1]?.focus({ preventScroll: true });
                        });
                    }}
                  >
                    <Icon name="history" className="assistant-history-closed" />
                    <Icon name="x" className="assistant-history-open" />
                  </IconButton>
                </span>
              ) : undefined}
            </AssistantComposer>
          </div>
          {activityPanel}
        </div>
      </PageFrame>
    </section>
  );
}
AssistantView.meta = {
  name: "assistant-view",
  parts: [
    "root",
    "layout",
    "messages",
    "viewport",
    "content",
    "latest",
    "composer",
    "feedback",
    "empty",
    "activity",
    "activityHeader",
    "activityBody",
    "section",
    "workDetail",
    "status",
    "history",
    "historyItem",
    "historyTrigger",
  ],
  agent: ["setModel", "setReasoning", "focus"],
} as const;

export type {
  AssistantViewProps,
  AssistantDraft,
  AssistantDraftChangeReason,
  AssistantChoiceChangeReason,
  AssistantAttachment,
  AssistantMessage,
  AssistantMessagePart,
  AssistantMessageAction,
  AssistantToolPart,
  AssistantTaskPart,
  AssistantProcessStep,
  AssistantActivity,
  AssistantWork,
  AssistantQuestion,
  AssistantChoice,
  AssistantLabels,
} from "./assistant-types";
export { assistantCopy } from "./assistant-types";
