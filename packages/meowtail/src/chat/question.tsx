import { createContext, h, useContext, type Context, type Props } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { actionRowRef } from "../shared/action-row-fit";
import { createPartScope, type PartProps } from "../internal/part-scope";

export interface ChatQuestionLabels {
  /** The text of a `ChatQuestionEyebrow` with no children. Defaults to "Needs your answer". */
  eyebrow?: string;
}
export interface ChatQuestionProps extends Props {
  /** Live built-in copy for the question's parts. */
  labels?: MaybeSignal<ChatQuestionLabels>;
  label?: never;
  question?: never;
  description?: never;
  feedback?: never;
  actions?: never;
  /** The id of the title element, which names the question section. */
  questionId?: string;
}

const question = createPartScope<Context<typeof ChatQuestion>["parts"]>("ChatQuestion");
const questionIdContext = createContext<string | undefined>(undefined);
const questionLabelsContext = createContext<MaybeSignal<ChatQuestionLabels> | undefined>(undefined);

/**
 * A question the assistant asks the user, with choices and a written answer, composed from
 * `ChatQuestionEyebrow`, `ChatQuestionTitle`, `ChatQuestionDescription`, `ChatQuestionContent`,
 * `ChatQuestionFeedback` and `ChatQuestionActions`. Presentation only: submission, cancellation
 * and question lifetime belong to the host.
 */
export function ChatQuestion(
  { questionId, labels, children, ref, ...props }: ChatQuestionProps,
  context: Context<typeof ChatQuestion>,
) {
  return (
    <section
      {...props}
      aria-labelledby={questionId ?? props["aria-labelledby"]}
      ref={[context.parts.root, ref]}
    >
      <question.Provider value={context.parts}>
        <questionIdContext.Provider value={questionId}>
          <questionLabelsContext.Provider value={labels}>{children}</questionLabelsContext.Provider>
        </questionIdContext.Provider>
      </question.Provider>
    </section>
  );
}

ChatQuestion.meta = {
  name: "chat-question",
  parts: ["root", "eyebrow", "title", "description", "content", "feedback", "actions"],
} as const;

/** A small label above the question; with no children it reads "Needs your answer". */
export function ChatQuestionEyebrow({ children, ...props }: PartProps) {
  const labels = useContext(questionLabelsContext);
  return question.part("eyebrow", "div", {
    ...props,
    children: children ?? derived(() => unwrap(labels)?.eyebrow ?? "Needs your answer"),
  });
}
/** The question itself; it names the section through `questionId`. */
export function ChatQuestionTitle(props: PartProps) {
  const id = useContext(questionIdContext);
  return question.part("title", "p", { id, ...props });
}
export function ChatQuestionDescription(props: PartProps) {
  return question.part("description", "p", props);
}
/** The choices and fields that answer the question. */
export function ChatQuestionContent(props: PartProps) {
  return question.part("content", "div", props);
}
/** A polite status line under the content, such as a submit error. */
export function ChatQuestionFeedback(props: PartProps) {
  return question.part("feedback", "div", { role: "status", ...props });
}
/** The question's buttons; the row keeps whole actions on one line while they fit. */
export function ChatQuestionActions({ ref, ...props }: PartProps) {
  return question.part("actions", "div", { ...props, ref: [ref, actionRowRef()] });
}
