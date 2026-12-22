import { h, keyed, type Context } from "meowjsx";
import { derived, mapSignal, signal, unwrap, type MaybeSignal } from "meowjsx/signal";
import { AssetCard, type StudioAsset } from "./asset-card";
import { Input } from "./input";
import { Text } from "./text";
import { Spinner } from "./spinner";

const defaultLabels = {
  gallery: "Asset gallery",
  search: "Search assets",
  media: "Media type",
  ratio: "Aspect ratio",
  allMedia: "All media",
  allRatios: "All ratios",
  images: "Images",
  videos: "Videos",
  audio: "Audio",
  landscape: "Landscape",
  portrait: "Portrait",
  square: "Square",
  loading: "Loading assets…",
  empty: "No matching assets. Try another search or filter.",
};

export interface GalleryProps {
  /** Fixed labels for this mount. */
  labels?: Partial<typeof defaultLabels>;
  assets: MaybeSignal<readonly StudioAsset[]>;
  loading?: MaybeSignal<boolean>;
  selected?: MaybeSignal<string | null>;
  /** Selection action with the proposed toggled ID (null when deselecting). */
  onSelect?: (asset: StudioAsset, nextId: string | null) => void;
  onOpen: (asset: StudioAsset) => void;
}

/** Filter a library of media records by text, media kind and aspect ratio. */
export function Gallery(
  {
    labels: labelOverrides,
    assets,
    loading = false,
    selected = null,
    onSelect,
    onOpen,
  }: GalleryProps,
  context: Context<typeof Gallery>,
) {
  const labels = { ...defaultLabels, ...labelOverrides };
  const query = signal("");
  const kind = signal("all");
  const aspect = signal("all");
  const visible = derived(() =>
    unwrap(assets).filter((asset) => {
      const ratio = asset.width && asset.height ? asset.width / asset.height : 0;
      return (
        (kind.value === "all" || asset.kind === kind.value) &&
        (aspect.value === "all" ||
          (ratio > 0 &&
            (aspect.value === "square"
              ? ratio === 1
              : aspect.value === "landscape"
                ? ratio > 1
                : ratio < 1))) &&
        `${asset.title} ${asset.prompt}`.toLowerCase().includes(query.value.trim().toLowerCase())
      );
    }),
  );
  return (
    <section
      ref={context.parts.root}
      aria-label={labels.gallery}
      aria-busy={derived(() => String(unwrap(loading)))}
    >
      <div ref={context.parts.filters}>
        <Input
          type="search"
          aria-label={labels.search}
          placeholder={labels.search}
          value={query}
          onValueChange={(value) => {
            query.value = value;
          }}
        />
        <select
          aria-label={labels.media}
          ref={context.parts.filter}
          value={kind}
          onChange={(event: Event) => {
            kind.value = (event.target as HTMLSelectElement).value;
          }}
        >
          <option value="all">{labels.allMedia}</option>
          <option value="image">{labels.images}</option>
          <option value="video">{labels.videos}</option>
          <option value="audio">{labels.audio}</option>
        </select>
        <select
          aria-label={labels.ratio}
          ref={context.parts.filter}
          value={aspect}
          onChange={(event: Event) => {
            aspect.value = (event.target as HTMLSelectElement).value;
          }}
        >
          <option value="all">{labels.allRatios}</option>
          <option value="landscape">{labels.landscape}</option>
          <option value="portrait">{labels.portrait}</option>
          <option value="square">{labels.square}</option>
        </select>
      </div>
      <Text variant="caption" role="status">
        {derived(() => (unwrap(loading) ? labels.loading : `${visible.value.length} assets`))}
      </Text>
      <div hidden={derived(() => !unwrap(loading))}>
        <Spinner />
      </div>
      <div
        hidden={derived(() => unwrap(loading) || visible.value.length !== 0)}
        ref={context.parts.empty}
      >
        {labels.empty}
      </div>
      <div ref={context.parts.grid} hidden={derived(() => unwrap(loading))}>
        {keyed(
          visible,
          (asset) => asset.id,
          (entry) =>
            mapSignal(entry, (asset) => (
              <AssetCard
                asset={asset}
                selected={derived(() => unwrap(selected) === asset.id)}
                onSelect={
                  onSelect
                    ? (item) => onSelect(item, unwrap(selected) === item.id ? null : item.id)
                    : undefined
                }
                onOpen={onOpen}
              />
            )),
        )}
      </div>
    </section>
  );
}
Gallery.meta = { name: "gallery", parts: ["root", "filters", "filter", "empty", "grid"] } as const;
