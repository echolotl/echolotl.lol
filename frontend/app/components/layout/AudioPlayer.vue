<template>
  <aside
    v-if="currentlyPlaying || error"
    class="audio-player"
    aria-label="Audio player"
    :style="{ '--filter-url': filterUrl }"
  >
    <Icon class="music-deco" icon="music-note-small" size="1.5lh" />
    <div
      v-if="currentlyPlaying"
      class="title five-x-seven-font"
      :class="theme ? 'light' : ''"
    >
      <span>{{ currentlyPlaying.title }}</span>
    </div>
    <div v-if="error" class="error" role="alert">{{ error }}</div>
    <div class="controls">
      <div class="progress-container">
        <span
          class="time"
          :style="{
            width: `${formatDuration(audioElement?.duration).length}ch`,
          }"
          ><SlotText
            :text="formatDuration(audioElement?.currentTime)"
            :options="{ skipUnchanged: true }"
        /></span>
        <Slider
          label="Progress"
          :min="0"
          :max="100"
          :step="0.1"
          :model-value="displayedProgress"
          thumb-border-color="var(--surface)"
          track-background="transparent"
          @update:model-value="seekPreview = $event"
          @change="commitSeek"
        >
          <template #track="{ dragging }">
            <ProgressBar
              label="Playback progress"
              :value="displayedProgress"
              :animated="!paused && !dragging"
              :track-background="progressTrackBackground"
              aria-hidden="true"
            />
          </template>
        </Slider>
        <span class="time">{{ formatDuration(audioElement?.duration) }}</span>
      </div>

      <button v-if="currentlyPlaying" type="button" @click="togglePlayback">
        <Icon :icon="paused ? 'play' : 'pause'" size="1.5rem" />
      </button>
      <button
        type="button"
        class="volume-trigger"
        popovertarget="audio-volume"
        aria-label="Volume"
      >
        <Icon icon="sound" size="1.5rem" />
      </button>
      <div
        id="audio-volume"
        class="slider-popover volume-popover"
        popover="auto"
      >
        <Slider
          label="Volume"
          :step="0.01"
          vertical
          v-model="volume"
          thumb-border-color="var(--surface)"
          :track-background="`linear-gradient(to top, var(--theme-color) ${volume * 100}%, var(--text-secondary) ${volume * 100}%)`"
          @update:model-value="setVolume"
        />
        <span class="volume-num">{{ Math.round(Number(volume) * 100) }}%</span>
      </div>
      <button
        type="button"
        class="speed-trigger"
        popovertarget="audio-speed"
        aria-label="Playback speed"
      >
        <Icon icon="time" size="1.5rem" />
      </button>
      <div id="audio-speed" class="slider-popover speed-popover" popover="auto">
        <Slider
          label="Playback speed"
          :min="0.5"
          :max="2"
          :step="0.1"
          vertical
          v-model="speed"
          thumb-border-color="var(--surface)"
          @update:model-value="setSpeed"
        />
        <span class="speed-num">{{ speed }}x</span>
      </div>
      <button
        type="button"
        class="info-trigger"
        popovertarget="audio-info"
        aria-label="Audio information"
      >
        <Icon icon="info" size="1.5rem" />
      </button>
      <div id="audio-info" class="slider-popover info-popover" popover="auto">
        <div class="section">
          <h3 class="lotl-font">{{ currentlyPlaying?.title || "None" }}</h3>
          <span class="description">
            {{ currentlyPlaying?.description || "No description" }}
          </span>
        </div>
        <div class="section" v-if="currentlyPlaying?.created_at">
          <h4><Icon icon="date" size="1.2lh" /><span>Date Created</span></h4>

          <time :datetime="currentlyPlaying.created_at">{{
            new Date(currentlyPlaying.created_at).toLocaleDateString(
              undefined,
              {
                timeZone: "UTC",
              },
            )
          }}</time>
        </div>
        <div class="section" v-if="currentlyPlaying?.tags?.length">
          <h4><Icon icon="tag" size="1.2lh" /><span>Tags</span></h4>
          <TagList>
            <Tag v-for="(tag, index) in currentlyPlaying.tags" :key="index">{{
              tag
            }}</Tag>
          </TagList>
        </div>
        <div class="section" v-if="currentlyPlaying?.bpm">
          <h4><Icon icon="time" size="1.2lh" /><span>BPM</span></h4>
          <span>{{ currentlyPlaying.bpm }}</span>
        </div>
        <div class="section" v-if="currentlyPlaying?.genre">
          <h4><Icon icon="music-note" size="1.2lh" /><span>Genre</span></h4>
          <span>{{ currentlyPlaying.genre }}</span>
        </div>
        <div class="section" v-if="currentlyPlaying?.variants?.length">
          <h4><Icon icon="layers" size="1.2lh" /><span>Variants</span></h4>
          <div class="variants" role="group" aria-label="Audio variants">
            <button
              type="button"
              :class="{ active: selectedVariantIndex === null }"
              :aria-pressed="selectedVariantIndex === null"
              @click="selectVariant(null)"
            >
              Original
            </button>
            <button
              v-for="(variant, index) in currentlyPlaying.variants"
              :key="index"
              type="button"
              :class="{ active: selectedVariantIndex === index }"
              :aria-pressed="selectedVariantIndex === index"
              @click="selectVariant(index)"
            >
              {{ variant.label || "Alt " + (index + 1) }}
            </button>
          </div>
        </div>
      </div>
      <button type="button" @click="stopSong">
        <Icon icon="close" size="1.5rem" />
      </button>
    </div>
  </aside>
  <audio ref="audioElement" preload="metadata" />
</template>

<script setup lang="ts">
import Icon from "../ui/Icon.vue";
import ProgressBar from "../ui/ProgressBar.vue";
import Slider from "../ui/Slider.vue";
import Tag from "../ui/Tag.vue";
import TagList from "../ui/TagList.vue";
import { SlotText } from "slot-text/vue";
import "slot-text/style.css";
import { useAudioPlayer } from "~/composables/useAudioPlayer";

function formatDuration(duration?: number) {
  if (!duration) return "0:00";
  const minutes = Math.floor(duration / 60);
  const seconds = Math.floor(duration % 60);
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

const audioElement = ref<HTMLAudioElement | null>(null);
const {
  currentlyPlaying,
  paused,
  error,
  setAudioElement,
  playSong,
  selectVariant,
  selectedVariantIndex,
  pause,
  stopSong,
  seek,
  setVolume,
  setSpeed,
  progress,
  speed,
  volume,
  bufferedRanges,
} = useAudioPlayer();
const { url: filterUrl } = useSketchFilter({ color: "var(--surface)" });
const { theme } = useTheme();
const router = useRouter();
const seekPreview = ref<number | null>(null);
const displayedProgress = computed(() => seekPreview.value ?? progress.value);

function commitSeek(value: number) {
  progress.value = value;
  seek(value);
  seekPreview.value = null;
}

function goToArtWithTag(tag: string) {
  router.push({ path: "/art", query: { tags: tag } });
}

const progressTrackBackground = computed(() => {
  const unbuffered =
    "color-mix(in oklab, var(--text-secondary) 35%, transparent)";
  const stops = bufferedRanges.value.flatMap(({ start, end }) => [
    `${unbuffered} ${start}%`,
    `var(--text-secondary) ${start}%`,
    `var(--text-secondary) ${end}%`,
    `${unbuffered} ${end}%`,
  ]);
  return `linear-gradient(to right, ${unbuffered} 0%, ${stops.length ? `${stops.join(", ")}, ` : ""}${unbuffered} 100%)`;
});

function togglePlayback() {
  if (!currentlyPlaying.value) return;
  if (paused.value) {
    playSong(currentlyPlaying.value);
  } else {
    pause();
  }
}

onMounted(() => setAudioElement(audioElement.value));
onBeforeUnmount(() => {
  stopSong();
  setAudioElement(null);
});
</script>

<style scoped lang="scss">
.audio-player {
  position: fixed;
  right: 1rem;
  bottom: 1rem;
  z-index: 100;
  background: var(--surface);
  padding: 0.3rem;
  border-radius: 9999px;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  filter: var(--filter-url);
}

.music-deco {
  position: absolute;
  left: -18px;
  top: -12px;
  color: var(--theme-color);
}

.title {
  position: absolute;
  top: -1.25rem;
  padding: 0.3rem 0.5rem;
  border-radius: 6px;
  left: -0.15rem;
  font-size: 1rem;
  overflow-wrap: anywhere;
  margin-left: 16px;
  isolation: isolate;
  background-color: hsl(from var(--theme-color) h 100% 5%);
  box-shadow: inset 0 0 4px hsla(from var(--theme-color) h 90% 90% / 0.25);
  text-shadow:
    1px 1px 2px #0000003d,
    0 0 4px var(--theme-color);
  color: hsl(from var(--theme-color) h 90% 90%);
  transition:
    background-color 0.3s ease,
    box-shadow 0.3s ease;
  &.light {
    background-color: hsl(from var(--theme-color) h 66% 25%);
    box-shadow: inset 0 0 4px hsla(from var(--theme-color) h 100% 75% / 0.75);
  }
  &::after {
    content: "";
    display: block;
    position: absolute;
    bottom: 3px;
    left: 50%;
    transform: translateX(-50%);
    width: 90%;
    background: linear-gradient(
      to top,
      hsla(from var(--theme-color) h 90% 25% / 0.25),
      transparent
    );
    z-index: 0;
    height: 12px;
    border-radius: 4px;
    background-blend-mode: plus-lighter;
  }
  > span {
    animation: flicker 0.1s infinite;
    display: inline-block;
    position: relative;
    z-index: 3;
  }
}

.controls {
  display: flex;
  gap: 0.1rem;
  .progress-container {
    display: flex;
    align-items: center;
    gap: 0.5rem;
    margin: 0 0.5rem;
    .time {
      font-size: var(--small-text);
      color: var(--text-secondary);
      flex: none;
      white-space: nowrap;
      text-align: right;
      font-variant-numeric: tabular-nums;
      font-weight: 600;
    }
  }
  button {
    padding: 0.25rem 0.25rem;
    border-radius: 12px;
  }
}

.volume-trigger {
  anchor-name: --audio-volume;
}

.speed-trigger {
  anchor-name: --audio-speed;
}

.info-trigger {
  anchor-name: --audio-info;
}

.slider-popover {
  position: fixed;
  inset: auto;
  bottom: calc(anchor(top) + 1rem);
  left: anchor(center);
  transform: translateX(-50%);
  box-sizing: border-box;
  margin: 0;

  padding: 0.5rem;
  padding-top: 0.75rem;
  border: 0;
  border-radius: 12px;
  background: var(--surface);
  color: var(--text);

  &:popover-open {
    display: flex;
    flex-direction: column;
    align-items: center;
    gap: 0.5rem;
  }

  .volume-num,
  .speed-num {
    font-size: 0.875rem;
    white-space: nowrap;
  }
}

.volume-popover {
  position-anchor: --audio-volume;
  .volume-num {
    width: 5ch;
    text-align: center;
  }
}

.speed-popover {
  position-anchor: --audio-speed;
  .speed-num {
    width: 4ch;
    text-align: center;
  }
}
.info-popover {
  position-anchor: --audio-info;
  left: auto;
  right: anchor(right);
  transform: none;
  width: 300px;
  padding: 0.75rem;
  padding-top: 0.75rem;
  &:popover-open {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    gap: 0.5rem;
  }
  h3 {
    margin: 0;
  }
  h4 {
    margin: 0;
    font-size: var(--small-text);
    color: var(--text-secondary);
    text-transform: uppercase;
    display: flex;
    align-items: center;
    gap: 0.3rem;
    > span {
      text-box-trim: trim-end;
    }
  }
  .description {
    color: var(--text-secondary);
    font-size: var(--small-text);
  }
  .section {
    margin-bottom: 0.25rem;
    display: flex;
    flex-direction: column;
    gap: 0.3rem;
  }

  .variants {
    display: flex;
    gap: 0.3rem;
    > button {
      padding: 0.075rem 0.3rem;
      border-radius: 12px;
      background: var(--background);
      font-size: var(--small-text);
      &.active {
        background: var(--primary);
      }
    }
  }
}

.error {
  color: var(--red);
}

@keyframes flicker {
  0% {
    opacity: 0.98;
  }
  100% {
    opacity: 0.8;
  }
}

@media (max-width: 768px) {
  .audio-player {
    left: 0;
    right: 0;
    bottom: 0;
    box-sizing: border-box;
    flex-direction: column;
    align-items: stretch;
    gap: 0.25rem;
    padding: 0.5rem 0.75rem calc(0.5rem + env(safe-area-inset-bottom));
    border-radius: 12px 12px 0 0;
  }

  .music-deco {
    display: none;
  }

  .title {
    position: relative;
    margin: 0;
    text-align: center;
  }

  .controls {
    width: 100%;
    flex-wrap: wrap;
    justify-content: center;

    .progress-container {
      order: -1;
      flex: 1 1 100%;
      box-sizing: border-box;
      width: 100%;
      min-width: 0;
      margin: 0;

      :deep(.slider) {
        flex: 1;
        width: auto;
        min-width: 0;
      }
    }
  }
}
</style>
