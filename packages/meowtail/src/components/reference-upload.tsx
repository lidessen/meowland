import { h, keyed, type Context } from "meowjsx";
import { derived, mapSignal, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { Badge } from "./badge";
import { Button } from "./button";
import { Text } from "./text";
import type { StudioAsset } from "./asset-card";
import { ImagePreview } from "./image-preview";

export interface StudioReference {
  id: string;
  name: string;
  thumbnail?: string;
  status: "uploading" | "ready" | "error";
  message?: string;
}
/** Convert a library asset to a reference without taking ownership of its URL. */
export function referenceFromAsset(asset: StudioAsset): StudioReference {
  return {
    id: asset.id,
    name: asset.title,
    thumbnail: asset.kind === "image" ? asset.src : asset.thumbnail,
    status: "ready",
  };
}

const defaultLabels = {
  title: "Reference media",
  remove: "Remove",
  choose: "Choose reference files",
  drop: "Drop images, video or audio here",
  invalidType: "Choose an image, video or audio file.",
  invalidSize: "File is empty or exceeds the size limit.",
  invalidCount: "Reference limit reached.",
  invalid: "Some files were rejected. Choose nonempty media within the size limit.",
};

export interface ReferenceUploadProps {
  /** Fixed labels for this mount. */
  labels?: Partial<typeof defaultLabels>;
  references: MaybeSignal<readonly StudioReference[]>;
  onFiles: (files: readonly File[]) => void;
  onRemove: (id: string) => void;
  maxBytes?: number;
  maxCount?: number;
  error?: MaybeSignal<string>;
}

/** A file picker and drop target with host-owned reference records and validation. */
export function ReferenceUpload(
  {
    labels: labelOverrides,
    references,
    onFiles,
    onRemove,
    maxCount = Infinity,
    error: hostError = "",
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
    const valid: File[] = [];
    const errors = new Set<string>();
    const available = Math.max(0, maxCount - unwrap(references).length);
    for (const file of files) {
      if (!/^(image|video|audio)\//.test(file.type)) errors.add(labels.invalidType);
      else if (!file.size || file.size > maxBytes) errors.add(labels.invalidSize);
      else if (valid.length >= available) errors.add(labels.invalidCount);
      else valid.push(file);
    }
    error.value = errors.size ? (labelOverrides?.invalid ?? [...errors].join(" ")) : "";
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
          {Number.isFinite(maxCount) ? ` · ${maxCount} references maximum` : ""}
        </Text>
      </div>
      <Text
        ref={context.parts.error}
        role="alert"
        hidden={derived(() => !error.value && !unwrap(hostError))}
      >
        {derived(() => [error.value, unwrap(hostError)].filter(Boolean).join(" "))}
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
                    <Badge
                      tone={
                        item.status === "error"
                          ? "danger"
                          : item.status === "ready"
                            ? "success"
                            : "neutral"
                      }
                    >
                      {item.status}
                    </Badge>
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
  parts: ["root", "drop", "list", "item", "copy", "error"],
} as const;
