import { h, type Context } from "meowjsx";
import { derived, unwrap, type MaybeSignal } from "meowjsx/signal";
import { Button } from "./button";
import { Text } from "./text";
import { Badge } from "./badge";
import { Inline } from "./inline";
import { ImagePreview } from "./image-preview";

export interface StudioAsset {
  id: string;
  title: string;
  kind: "image" | "video" | "audio";
  src: string;
  thumbnail?: string;
  /** Optional host-provided format label, such as PNG or WAV. */
  format?: string;
  prompt: string;
  width?: number;
  height?: number;
  duration?: number;
  peaks?: readonly number[];
  status?: string;
  model?: string;
  parameters?: string;
  createdAt?: string;
}

export function mediaTime(seconds: number): string {
  const total = Number.isFinite(seconds) ? Math.max(0, Math.floor(seconds)) : 0;
  return `${Math.floor(total / 60)}:${String(total % 60).padStart(2, "0")}`;
}

export function assetDetails(asset: StudioAsset): string {
  return [
    asset.format,
    asset.width && asset.height ? `${asset.width} × ${asset.height}` : "",
    asset.duration === undefined ? "" : mediaTime(asset.duration),
    asset.status,
  ]
    .filter(Boolean)
    .join(" · ");
}

const defaultLabels = {
  open: "Open",
  select: "Select",
  selected: "Selected",
  audio: "Audio",
  video: "Video",
};

export interface AssetCardProps {
  /** Fixed labels for this mount. */
  labels?: Partial<typeof defaultLabels>;
  asset: StudioAsset;
  selected?: MaybeSignal<boolean>;
  onOpen: (asset: StudioAsset) => void;
  onSelect?: (asset: StudioAsset) => void;
}

/** A media record with separate preview and selection actions. */
export function AssetCard(
  { labels: labelOverrides, asset, selected = false, onOpen, onSelect }: AssetCardProps,
  context: Context<typeof AssetCard>,
) {
  const labels = { ...defaultLabels, ...labelOverrides };
  return (
    <article
      ref={context.parts.root}
      data-selected={derived(() => (unwrap(selected) ? "" : undefined))}
    >
      <button
        type="button"
        ref={context.parts.preview}
        aria-label={[labels.open, asset.title].join(" ")}
        onClick={() => onOpen(asset)}
      >
        {asset.kind === "image" || asset.thumbnail ? (
          <ImagePreview src={asset.thumbnail ?? asset.src} alt={asset.title} />
        ) : (
          <span ref={context.parts.placeholder}>
            {asset.kind === "audio" ? labels.audio : labels.video}
          </span>
        )}
      </button>
      <div ref={context.parts.copy}>
        <Inline justify="between" align="center">
          <Badge>{asset.kind}</Badge>
          <Text variant="caption">{assetDetails(asset)}</Text>
        </Inline>
        <strong ref={context.parts.title}>{asset.title}</strong>
        <Text variant="secondary" ref={context.parts.prompt}>
          {asset.prompt}
        </Text>
        {onSelect && (
          <Button
            variant="outline"
            size="small"
            aria-pressed={derived(() => String(unwrap(selected)))}
            onClick={() => onSelect(asset)}
          >
            {derived(() => (unwrap(selected) ? labels.selected : labels.select))}
          </Button>
        )}
      </div>
    </article>
  );
}
AssetCard.meta = {
  name: "asset-card",
  parts: ["root", "preview", "placeholder", "copy", "title", "prompt"],
} as const;
