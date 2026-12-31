import { h, type Component, type VNode } from "../../src/runtime";
import { signal } from "../../src/signal";
import { tag, tags, type Tag } from "../../src/tags";

const card: VNode = tags.div({ className: "card", id: "main" }, "hello", tags.span("world"));
const directChild: VNode = tags.div("hello");
const noArguments: VNode = tags.div();
const siblingChildren: VNode = tags.section(tags.h1("Title"), tags.p("Body"));
const svg: VNode = tags.svg({ viewBox: "0 0 10 10" }, tags.circle({ cx: 5 }));
const signalChild: VNode = tags.div(signal("dynamic"));
const vnodeChild: VNode = tags.div(h("span", null, "child"));

const Label: Component<{ readonly label: string }> = ({ label }) => h("span", null, label);
const Wrapped = tag(Label);
const wrappedWithProps: VNode = Wrapped({ label: "typed" }, "child");
const wrappedWithChildren: VNode = Wrapped("child");
// @ts-expect-error Required component props are checked.
Wrapped({});
// @ts-expect-error Component prop types are checked.
Wrapped({ label: 1 });
// @ts-expect-error Unknown component props are rejected.
Wrapped({ label: "typed", missing: true });

const Plain: Component = () => "plain";
const plainWithChildren: VNode = tag(Plain)("child");

const explicitTag: Tag = tags.article;
const explicitNode: VNode = explicitTag({ id: "article" }, "body");

void card;
void directChild;
void noArguments;
void siblingChildren;
void svg;
void signalChild;
void vnodeChild;
void wrappedWithProps;
void wrappedWithChildren;
void plainWithChildren;
void explicitNode;
