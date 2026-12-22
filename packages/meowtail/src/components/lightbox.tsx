import { h, keyed, type Context } from "meowjsx";
import { derived, mapSignal, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { Dialog, DialogContent, DialogTitle, DialogClose } from "./dialog";
import { Button } from "./button";
import { Inline } from "./inline";
import { Text } from "./text";
import { AudioPreview } from "./audio-preview";
import { assetDetails, type StudioAsset } from "./asset-card";

const defaultLabels = {
  title: "Asset preview",
  close: "Close",
  previous: "Previous",
  next: "Next",
  fit: "Fit",
  zoom: "Zoom",
  use: "Use as reference",
  prompt: "Prompt",
  details: "Media details",
  model: "Model",
  parameters: "Parameters",
  created: "Created",
};

export interface LightboxProps {
  /** Fixed labels for this mount. */
  labels?: Partial<typeof defaultLabels>;
  assets: MaybeSignal<readonly StudioAsset[]>;
  activeId: MaybeSignal<string | null>;
  onNavigate: (id: string) => void;
  onDismiss: () => void;
  onUse?: (asset: StudioAsset) => void;
}

/**
 * A modal media viewer with host-owned selection and shared Dialog focus management.
 * @keyboard ArrowLeft, ArrowRight | Navigate media outside native playback controls.
 * @keyboard Escape | Dismiss and restore focus to the opener.
 */
export function Lightbox(
  { labels: labelOverrides, assets, activeId, onNavigate, onDismiss, onUse }: LightboxProps,
  context: Context<typeof Lightbox>,
) {
  const labels = { ...defaultLabels, ...labelOverrides };
  const index = derived(() => unwrap(assets).findIndex((asset) => asset.id === unwrap(activeId)));
  const current = derived(() => (index.value < 0 ? [] : [unwrap(assets)[index.value]!]));
  function move(offset: number) {
    const next = unwrap(assets)[index.value + offset];
    if (next) {
      closeButton?.focus({ preventScroll: true });
      onNavigate(next.id);
    }
  }
  let closeButton: HTMLElement | null = null;
  return (
    <Dialog
      open={derived(() => index.value >= 0)}
      onOpenChange={(open) => {
        if (!open) onDismiss();
      }}
    >
      <DialogContent
        ref={context.parts.root}
        initialFocus={() => closeButton}
        onKeyDown={(event) => {
          if ((event.target as HTMLElement).closest("input, video, audio")) return;
          if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
            event.preventDefault();
            move(event.key === "ArrowLeft" ? -1 : 1);
          }
        }}
      >
        <Inline align="center" justify="between">
          <DialogTitle>{labels.title}</DialogTitle>
          <Text variant="caption">
            {derived(() => `${index.value + 1} / ${unwrap(assets).length}`)}
          </Text>
          <DialogClose
            render={(bindings) => (
              <Button
                {...bindings}
                ref={[
                  bindings.ref,
                  (element: HTMLElement) => {
                    closeButton = element;
                  },
                ]}
                variant="outline"
              >
                {labels.close}
              </Button>
            )}
          />
        </Inline>
        <Inline align="center" justify="between">
          <Button
            variant="outline"
            disabled={derived(() => index.value <= 0)}
            onClick={() => move(-1)}
          >
            {labels.previous}
          </Button>
          <Button
            variant="outline"
            disabled={derived(() => index.value >= unwrap(assets).length - 1)}
            onClick={() => move(1)}
          >
            {labels.next}
          </Button>
        </Inline>
        {keyed(
          current,
          (asset) => asset.id,
          (entry) =>
            mapSignal(entry, (asset) => {
              const zoom = signal(false);
              return (
                <div ref={context.parts.detail}>
                  <div ref={context.parts.summary}>
                    <strong>{asset.title}</strong>
                    <Text variant="caption" aria-label={labels.details}>
                      {[asset.kind, assetDetails(asset)].filter(Boolean).join(" · ")}
                    </Text>
                  </div>
                  <div
                    ref={context.parts.media}
                    data-zoom={derived(() => (zoom.value ? "" : undefined))}
                  >
                    {asset.kind === "image" ? (
                      <img src={asset.src} alt={asset.title} />
                    ) : asset.kind === "video" ? (
                      <video src={asset.src} poster={asset.thumbnail} controls playsInline />
                    ) : (
                      <AudioPreview src={asset.src} title={asset.title} peaks={asset.peaks} />
                    )}
                  </div>
                  {asset.kind === "image" && (
                    <Button
                      variant="outline"
                      onClick={() => {
                        zoom.value = !zoom.value;
                      }}
                    >
                      {derived(() => (zoom.value ? labels.fit : labels.zoom))}
                    </Button>
                  )}
                  <dl ref={context.parts.metadata}>
                    {[
                      [labels.prompt, asset.prompt],
                      [labels.model, asset.model],
                      [labels.parameters, asset.parameters],
                      [labels.created, asset.createdAt],
                    ]
                      .filter(([, value]) => value)
                      .map(([label, value]) => (
                        <div ref={context.parts.field}>
                          <dt>{label}</dt>
                          <dd>{value}</dd>
                        </div>
                      ))}
                  </dl>
                  {onUse && <Button onClick={() => onUse(asset)}>{labels.use}</Button>}
                </div>
              );
            }),
        )}
      </DialogContent>
    </Dialog>
  );
}
Lightbox.meta = {
  name: "lightbox",
  parts: ["root", "detail", "media", "metadata", "field", "summary"],
} as const;
