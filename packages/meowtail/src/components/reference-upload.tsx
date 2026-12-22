import { h, keyed, type Context } from "meowjsx";
import { derived, mapSignal, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { Button } from "./button";
import { Text } from "./text";
import { ImagePreview } from "./image-preview";

export interface StudioReference {
  id: string;
  name: string;
  thumbnail?: string;
  status: "uploading" | "ready" | "error";
  message?: string;
}
const defaultLabels = {
  title: "Reference media",
  remove: "Remove",
  choose: "Choose reference files",
  drop: "Drop images, video or audio here",
  invalid: "Some files were rejected. Choose nonempty media within the size limit.",
};

export interface ReferenceUploadProps {
  /** Fixed labels for this mount. */
  labels?: Partial<typeof defaultLabels>;
  references: MaybeSignal<readonly StudioReference[]>;
  onFiles: (files: readonly File[]) => void;
  onRemove: (id: string) => void;
  maxBytes?: number;
}

/** A file picker and drop target with host-owned reference records and validation. */
export function ReferenceUpload(
  {
    labels: labelOverrides,
    references,
    onFiles,
    onRemove,
    maxBytes = 20 * 1024 * 1024,
  }: ReferenceUploadProps,
  context: Context<typeof ReferenceUpload>,
) {
  const labels = { ...defaultLabels, ...labelOverrides };
  let input: HTMLInputElement;
  let depth = 0;
  const dragging = signal(false);
  const error = signal("");
  function accept(files: File[]) {
    const valid = files.filter(
      (file) => /^(image|video|audio)\//.test(file.type) && file.size <= maxBytes && file.size > 0,
    );
    error.value = valid.length === files.length ? "" : labels.invalid;
    if (valid.length) onFiles(valid);
  }
  return (
    <section ref={context.parts.root} aria-label={labels.title}>
      <div
        ref={context.parts.drop}
        data-dragging={derived(() => (dragging.value ? "" : undefined))}
        onDragEnter={(event: DragEvent) => {
          event.preventDefault();
          depth++;
          dragging.value = true;
        }}
        onDragOver={(event: DragEvent) => event.preventDefault()}
        onDragLeave={() => {
          depth = Math.max(0, depth - 1);
          dragging.value = depth > 0;
        }}
        onDrop={(event: DragEvent) => {
          event.preventDefault();
          depth = 0;
          dragging.value = false;
          accept(Array.from(event.dataTransfer?.files ?? []));
        }}
      >
        <input
          type="file"
          accept="image/*,video/*,audio/*"
          multiple
          hidden
          ref={(element: HTMLInputElement) => {
            input = element;
          }}
          onChange={() => {
            accept(Array.from(input.files ?? []));
            input.value = "";
          }}
        />
        <Button variant="outline" onClick={() => input.click()}>
          {labels.choose}
        </Button>
        <Text variant="caption">
          {labels.drop} · Up to {Math.round(maxBytes / 1024 / 1024)} MB each
        </Text>
      </div>
      <Text role="alert" hidden={derived(() => !error.value)}>
        {error}
      </Text>
      <div ref={context.parts.list}>
        {keyed(
          derived(() => unwrap(references)),
          (item) => item.id,
          (entry) =>
            mapSignal(entry, (item) => (
              <div ref={context.parts.item}>
                {item.thumbnail && <ImagePreview src={item.thumbnail} alt={item.name} />}
                <div ref={context.parts.copy}>
                  <Text>{item.name}</Text>
                  <Text variant="caption" role="status">
                    {item.status}
                    {item.message ? ` · ${item.message}` : ""}
                  </Text>
                </div>
                <Button
                  size="small"
                  variant="quiet"
                  aria-label={[labels.remove, item.name].join(" ")}
                  onClick={() => onRemove(item.id)}
                >
                  {labels.remove}
                </Button>
              </div>
            )),
        )}
      </div>
    </section>
  );
}
ReferenceUpload.meta = {
  name: "reference-upload",
  parts: ["root", "drop", "list", "item", "copy"],
} as const;
