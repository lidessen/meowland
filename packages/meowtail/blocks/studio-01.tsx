import { h, type ComponentRenderContext } from "meowjsx";
import { ui } from "meowtail/theme";
import { signal } from "meowjsx/signal";
import {
  AudioPreview,
  Gallery,
  Lightbox,
  ReferenceUpload,
  referenceFromAsset,
  Page,
  PageHeader,
  PageHeaderCopy,
  PageHeaderTitle,
  PageHeaderDescription,
  Stack,
  Section,
  SectionTitle,
  type StudioAsset,
  type StudioReference,
} from "meowtail";

export function StudioWorkspace(
  { assets }: { assets: readonly StudioAsset[] },
  context: ComponentRenderContext,
) {
  const selected = signal<string | null>(null);
  const active = signal<string | null>(null);
  const references = signal<readonly StudioReference[]>([]);
  const urls = new Map<string, string>();
  let serial = 0;
  context.onCleanup(() => {
    for (const url of urls.values()) URL.revokeObjectURL(url);
  });
  function remove(id: string) {
    const url = urls.get(id);
    if (url) URL.revokeObjectURL(url);
    urls.delete(id);
    references.value = references.value.filter((item) => item.id !== id);
  }
  function useAsset(asset: StudioAsset) {
    if (!references.value.some((item) => item.id === asset.id)) {
      references.value = [...references.value, referenceFromAsset(asset)];
    }
    active.value = null;
  }
  const audio = assets.find((asset) => asset.kind === "audio");
  return (
    <Page width="wide" className={ui.p.panel}>
      <PageHeader>
        <PageHeaderCopy>
          <PageHeaderTitle>Media studio</PageHeaderTitle>
          <PageHeaderDescription>
            Browse your library and assemble references for the next creative direction.
          </PageHeaderDescription>
        </PageHeaderCopy>
      </PageHeader>
      <Stack>
        <Section titled>
          <SectionTitle>Asset library</SectionTitle>
          <Gallery
            assets={assets}
            selected={selected}
            onSelect={(_asset, id) => {
              selected.value = id;
            }}
            onOpen={(asset) => {
              active.value = asset.id;
            }}
          />
        </Section>
        <Section titled>
          <SectionTitle>References</SectionTitle>
          <ReferenceUpload
            references={references}
            onRemove={remove}
            onFiles={(files) => {
              const entries = files.map((file) => {
                const id = `local-${++serial}`;
                const thumbnail = file.type.startsWith("image/")
                  ? URL.createObjectURL(file)
                  : undefined;
                if (thumbnail) urls.set(id, thumbnail);
                return { id, name: file.name, thumbnail, status: "ready" as const };
              });
              references.value = [...references.value, ...entries];
            }}
          />
        </Section>
        {audio && (
          <Section titled>
            <SectionTitle>Sound direction</SectionTitle>
            <AudioPreview src={audio.src} title={audio.title} peaks={audio.peaks} />
          </Section>
        )}
      </Stack>
      <Lightbox
        assets={assets}
        activeId={active}
        onNavigate={(id) => {
          active.value = id;
        }}
        onDismiss={() => {
          active.value = null;
        }}
        onUse={useAsset}
      />
    </Page>
  );
}
