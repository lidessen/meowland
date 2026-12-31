import { createContext, h, useContext } from "meowjsx";
import { signal } from "meowjsx/signal";
import { defineStory, replaceComponent, type ComponentToolMeta } from "meowbook";
import { readCaptureFacts } from "../../src/web/capture-facts";
import {
  Button,
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogClose,
  DialogPanel,
  DialogHeader,
  DialogTitle,
  DialogHeaderTitle,
  DialogHeaderIdentity,
  DialogHeaderActions,
  Menu,
  MenuTrigger,
  MenuContent,
  MenuItem,
  PageFrame,
  mountRegionLayout,
  PageFrameHeader,
} from "meowtail";
import { createMeowtail } from "meowtail/registry";

const LabelContext = createContext("missing-context");
function CaptureButton({ label }: { label?: string }) {
  return (
    <button
      style="margin:4px;padding:8px;box-shadow:0 0 3px #333"
      aria-label={label ?? useContext(LabelContext)}
    >
      {label ?? useContext(LabelContext)}
    </button>
  );
}
function TransparentLayout({ children }: { children?: import("meowjsx").Child }) {
  return <div style="padding:12px">{children}</div>;
}
TransparentLayout.meta = { capture: { transparent: true } } satisfies ComponentToolMeta;
function VisibleLayout({ children }: { children?: import("meowjsx").Child }) {
  return <section style="padding:10px;background:#edf2f5">{children}</section>;
}
function TextOutput() {
  return "Text output";
}
function MultiRoot() {
  return [<span>First root</span>, <span style="margin-left:16px">Second root</span>];
}
function EmptyOutput() {
  return null;
}
function CaptureApp() {
  return (
    <LabelContext.Provider value="Inherited label">
      <TransparentLayout>
        <CaptureButton />
        <CaptureButton label="Second instance" />
        <VisibleLayout>
          <CaptureButton label="Nested" />
        </VisibleLayout>
        <TextOutput />
        <MultiRoot />
        <EmptyOutput />
      </TransparentLayout>
    </LabelContext.Provider>
  );
}
export const Tree = defineStory({ id: "capture/tree", render: () => <CaptureApp /> });
function ErrorPanel({ children }: { children?: import("meowjsx").Child }) {
  return (
    <aside>
      {children}
      <p>Replacement</p>
    </aside>
  );
}
export const Replaced = defineStory({
  id: "capture/replaced",
  replacements: [replaceComponent(TransparentLayout, ErrorPanel)],
  render: () => <CaptureApp />,
});
function HiddenOutput() {
  return <button style="display:none">Hidden</button>;
}
function OffscreenOutput() {
  return <button style="position:absolute;left:2000px">Offscreen</button>;
}
function ClippedOutput() {
  return <button style="position:absolute;top:200px">Clipped</button>;
}
function GeometryApp() {
  return (
    <div>
      <HiddenOutput />
      <OffscreenOutput />
      <div style="position:relative;overflow:hidden;width:100px;height:40px">
        <ClippedOutput />
      </div>
      <CaptureButton label="Visible" />
      <span style="overflow:hidden">
        <CaptureButton label="Inline visible" />
      </span>
    </div>
  );
}
export const Geometry = defineStory({ id: "capture/geometry", render: () => <GeometryApp /> });
function DynamicApp() {
  const child = signal<import("meowjsx").Child>(<CaptureButton label="Initial" />);
  return (
    <div>
      <button
        onclick={() => {
          child.value = Promise.resolve(<CaptureButton label="Deferred" />);
        }}
      >
        Replace
      </button>
      {child}
      <input aria-label="Draft" />
    </div>
  );
}
export const Dynamic = defineStory({ id: "capture/dynamic", render: () => <DynamicApp /> });
export const Timeout = defineStory({
  id: "capture/timeout",
  render: () => <CaptureButton />,
  ready: () => new Promise<void>(() => {}),
});
export const HiddenImages = defineStory({
  id: "capture/hidden-images",
  render: () => (
    <div>
      <CaptureButton label="Visible image fallback" />
      <img hidden src="data:image/png,invalid" alt="Hidden failed image" />
      <dialog>
        <img loading="lazy" src="/never-loaded.png" alt="Closed dialog image" />
      </dialog>
    </div>
  ),
});

function InspectorApp() {
  const rows = Array.from({ length: 30 }, (_, index) => <p>Reading row {index + 1}</p>);
  return (
    <div>
      <Dialog>
        <DialogTrigger render={(props) => <Button {...props}>Open short dialog</Button>} />
        <DialogContent keepMounted>
          <DialogPanel style={{ height: "220px", width: "400px" }}>
            <PageFrameHeader>
              <DialogHeader>
                <DialogHeaderIdentity>
                  <DialogTitle
                    id="inspector-dialog-title"
                    render={(part) => <DialogHeaderTitle {...part} />}
                  >
                    {"Inspector reading"}
                  </DialogTitle>
                </DialogHeaderIdentity>
                <DialogHeaderActions>
                  {<DialogClose render={(props) => <Button {...props}>Close dialog</Button>} />}
                </DialogHeaderActions>
              </DialogHeader>
            </PageFrameHeader>

            {rows}
            <input aria-label="Inspector draft" />
          </DialogPanel>
        </DialogContent>
      </Dialog>
      <PageFrame scrollOwner="content" style={{ height: "200px", width: "400px" }}>
        <div style="overflow:auto" data-inspector-scroll>
          {rows}
        </div>
      </PageFrame>
      <Menu id="inspector-menu">
        <MenuTrigger render={(bindings) => <Button {...bindings}>Open long menu</Button>} />
        <MenuContent>
          {Array.from({ length: 40 }, (_, index) => (
            <MenuItem>Action {index + 1}</MenuItem>
          ))}
        </MenuContent>
      </Menu>
      <select aria-label="Native inspector choice">
        <option>First</option>
        <option>Second</option>
      </select>
      <div data-inspector-shadow style="height:100px;width:240px" />
      <iframe title="Opaque inspector frame" srcdoc={'<input aria-label="Frame draft">'} />
    </div>
  );
}
export const Inspector = defineStory({
  id: "capture/inspector",
  render: () => <InspectorApp />,
  setup({ root, runtime, onCleanup }) {
    onCleanup(runtime.use(createMeowtail()));
    const host = root.querySelector<HTMLElement>("[data-inspector-shadow]")!;
    const layout = mountRegionLayout(
      host,
      {
        areas: [["reader"]],
        columns: ["fill"],
        rows: ["fill"],
        regions: { reader: { scrollOwner: "layout" } },
      },
      { isolateContent: true },
    );
    onCleanup(() => layout.dispose());
    const viewport = layout.regions.reader!;
    const input = document.createElement("input");
    input.setAttribute("aria-label", "Shadow draft");
    const content = document.createElement("div");
    content.style.cssText = "height:200px;flex-shrink:0";
    const nested = document.createElement("div");
    nested.style.cssText = "height:60px;overflow:auto";
    const long = document.createElement("div");
    long.style.height = "180px";
    nested.append(long);
    content.append(nested);
    viewport.append(input, content);
    const component = () => null;
    root.dataset.ambiguousFacts = JSON.stringify(
      readCaptureFacts(
        root.ownerDocument,
        [1, 2].map((id) => ({
          id,
          parent: null,
          component,
          originalComponent: component,
          nodes: new Set<Node>([viewport]),
        })),
      ),
    );
  },
});
function RequestsApp() {
  return <output data-testid="requests-output">Loading</output>;
}
export const Requests = defineStory({
  id: "capture/requests",
  mocks: { "GET /api/users": [{ id: 1, name: "Ada" }] },
  render: () => <RequestsApp />,
  async setup({ root }) {
    const users = (await (await fetch("/api/users")).json()) as { name: string }[];
    // The second request has no route, so it reaches the real fetch and is reported.
    const missing = await fetch("/api/missing?token=private");
    root.querySelector("output")!.textContent = `${users[0]!.name} · missing ${missing.status}`;
  },
});
export const NoMocks = defineStory({
  id: "capture/no-mocks",
  render: () => <RequestsApp />,
});
