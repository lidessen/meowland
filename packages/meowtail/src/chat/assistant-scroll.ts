interface ReadingAnchor {
  id: string;
  offset: number;
}
import { pauseScrollAreaFollowing, type ScrollAreaController } from "../internal/scroll-area";

/** The transcript has exactly one scroll owner. The latest control belongs to this viewport. */
export function assistantScroll(
  viewport: HTMLElement,
  content: HTMLElement,
  controller: ScrollAreaController,
  onLatest: (latest: boolean) => void,
) {
  let anchor: ReadingAnchor | undefined;
  let top = viewport.scrollTop;
  let restoring = false;
  const rows = () => [...content.querySelectorAll<HTMLElement>("[data-assistant-message-id]")];
  const atLatest = () => viewport.scrollHeight - viewport.clientHeight - viewport.scrollTop <= 24;
  const capture = () => {
    top = viewport.scrollTop;
    const origin = viewport.getBoundingClientRect().top;
    const row = rows().find((item) => item.getBoundingClientRect().bottom > origin);
    anchor = row
      ? { id: row.dataset.assistantMessageId!, offset: row.getBoundingClientRect().top - origin }
      : undefined;
  };
  const restore = () => {
    if (!viewport.clientHeight) return;
    restoring = true;
    if (!controller.isSticking()) {
      const row = anchor && rows().find((item) => item.dataset.assistantMessageId === anchor!.id);
      viewport.scrollTop =
        row && anchor
          ? viewport.scrollTop +
            row.getBoundingClientRect().top -
            viewport.getBoundingClientRect().top -
            anchor.offset
          : top;
    }
    capture();
    onLatest(atLatest());
    restoring = false;
  };
  const scroll = () => {
    if (restoring) return;
    capture();
    onLatest(atLatest());
  };
  const inspectCollapsible = (event: MouseEvent) => {
    const summary = event.target instanceof Element ? event.target.closest("summary") : null;
    if (!summary || !content.contains(summary)) return;
    // Expanding an earlier process is a reading action, not a request to follow its new height.
    pauseScrollAreaFollowing(controller);
    capture();
  };
  viewport.addEventListener("scroll", scroll, { passive: true });
  viewport.addEventListener("click", inspectCollapsible);
  let frame = 0;
  const scheduleRestore = () => {
    if (frame) return;
    frame = requestAnimationFrame(() => {
      frame = 0;
      restore();
    });
  };
  const observer = new ResizeObserver(scheduleRestore);
  observer.observe(viewport);
  observer.observe(content);
  restore();
  return {
    beforeUpdate: capture,
    afterUpdate: restore,
    /** Bring one message to the top of the reading area and keep it there as rows resize. */
    reveal(id: string) {
      const row = rows().find((item) => item.dataset.assistantMessageId === id);
      if (!row) return;
      pauseScrollAreaFollowing(controller);
      restoring = true;
      viewport.scrollTop +=
        row.getBoundingClientRect().top -
        viewport.getBoundingClientRect().top -
        Math.min(viewport.clientHeight / 6, 48);
      capture();
      onLatest(atLatest());
      restoring = false;
      viewport.focus({ preventScroll: true });
    },
    latest() {
      controller.scrollToEnd();
      capture();
      onLatest(atLatest());
      viewport.focus({ preventScroll: true });
    },
    dispose() {
      if (frame) cancelAnimationFrame(frame);
      observer.disconnect();
      viewport.removeEventListener("scroll", scroll);
      viewport.removeEventListener("click", inspectCollapsible);
    },
  };
}
