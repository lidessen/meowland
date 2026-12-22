import { h, type Context } from "meowjsx";
import { derived, signal } from "meowjsx/signal";
import { Button } from "./button";
import { Text } from "./text";
import { mediaTime } from "./asset-card";

const defaultLabels = {
  title: "Audio preview",
  position: "Playback position",
  play: "Play",
  pause: "Pause",
  unavailable: "Audio unavailable",
};

export interface AudioPreviewProps {
  /** Fixed labels for this mount. */
  labels?: Partial<typeof defaultLabels>;
  /** Media source for this mount. */
  src?: string;
  title?: string;
  /** Fixed, normalized peak amplitudes for this media source. */
  peaks?: readonly number[];
}

/** An accessible audio transport with native seeking and playback state. */
export function AudioPreview(
  { labels: labelOverrides, src, title, peaks }: AudioPreviewProps,
  context: Context<typeof AudioPreview>,
) {
  const labels = { ...defaultLabels, ...labelOverrides };
  let audio: HTMLAudioElement | undefined;
  const playing = signal(false);
  const elapsed = signal(0);
  const duration = signal(0);
  const error = signal(!src);
  const disabled = derived(() => error.value || !duration.value);
  function update(event: Event) {
    const element = event.target as HTMLAudioElement;
    elapsed.value = element.currentTime;
    duration.value = Number.isFinite(element.duration) ? element.duration : 0;
  }
  return (
    <div ref={context.parts.root} role="group" aria-label={title ?? labels.title}>
      <audio
        src={src}
        preload="metadata"
        ref={(element: HTMLAudioElement) => {
          audio = element;
          return () => {
            element.pause();
            audio = undefined;
          };
        }}
        onLoadedMetadata={update}
        onDurationChange={update}
        onTimeUpdate={update}
        onPlay={() => {
          playing.value = true;
        }}
        onPause={() => {
          playing.value = false;
        }}
        onEnded={() => {
          playing.value = false;
        }}
        onError={() => {
          error.value = true;
          playing.value = false;
        }}
      />
      <Button
        variant="outline"
        disabled={disabled}
        onClick={() => {
          if (!audio) return;
          if (audio.paused)
            void audio.play().catch(() => {
              error.value = true;
            });
          else audio.pause();
        }}
      >
        {derived(() => (playing.value ? labels.pause : labels.play))}
      </Button>
      <div ref={context.parts.track}>
        <Text variant="label">{title ?? labels.title}</Text>
        <div ref={context.parts.timeline} data-peaks={peaks?.length ? "" : undefined}>
          {peaks?.length ? (
            <div ref={context.parts.waveform} aria-hidden="true">
              {peaks.map((peak, index) => (
                <span
                  ref={context.parts.bar}
                  style={{
                    height: `${Math.max(8, Math.min(100, Number.isFinite(peak) ? peak * 100 : 0))}%`,
                  }}
                  data-played={derived(() =>
                    duration.value > 0 &&
                    elapsed.value / duration.value >= (index + 1) / peaks.length
                      ? ""
                      : undefined,
                  )}
                />
              ))}
            </div>
          ) : null}
          <input
            ref={context.parts.scrubber}
            type="range"
            min={0}
            max={duration}
            step="any"
            value={elapsed}
            disabled={disabled}
            aria-label={labels.position}
            aria-valuetext={derived(() => mediaTime(elapsed.value))}
            onInput={(event: Event) => {
              if (audio) {
                audio.currentTime = Number((event.target as HTMLInputElement).value);
                elapsed.value = audio.currentTime;
              }
            }}
          />
        </div>
        <Text variant="caption">
          {derived(() =>
            error.value
              ? labels.unavailable
              : `${mediaTime(elapsed.value)} / ${mediaTime(duration.value)}`,
          )}
        </Text>
      </div>
    </div>
  );
}
AudioPreview.meta = {
  name: "audio-preview",
  parts: ["root", "track", "scrubber", "waveform", "bar", "timeline"],
} as const;
