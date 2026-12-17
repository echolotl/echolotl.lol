<template>
  <aside
    v-if="currentlyPlaying || error"
    class="audio-player"
    aria-label="Audio player"
    :style="{ '--filter-url': filterUrl }"
  >
    <Icon class="music-deco" icon="music-note" size="2lh" />
    <div v-if="currentlyPlaying" class="title five-x-seven-font">
      <span>{{ currentlyPlaying.title }}</span>
    </div>
    <div v-if="error" class="error" role="alert">{{ error }}</div>
    <div class="controls">
      <div class="progress-container">
        <span class="time lotl-font"
          ><SlotText
            :text="formatDuration(audioElement?.currentTime)"
            :options="{ skipUnchanged: true }"
        /></span>
        <Slider
          label="Progress"
          :min="0"
          :max="100"
          :step="0.1"
          v-model="progress"
          thumb-border-color="var(--surface)"
          @update:model-value="seek"
        />
        <span class="time lotl-font">{{
          formatDuration(audioElement?.duration)
        }}</span>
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
          @update:model-value="setVolume"
        />
        <span>{{ Math.round(Number(volume) * 100) }}%</span>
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
        <span>{{ speed }}x</span>
      </div>
      <button type="button" @click="stopSong">
        <Icon icon="close" size="1.5rem" />
      </button>
    </div>
  </aside>
  <audio ref="audioElement" preload="metadata" @ended="pause" />
</template>

<script setup lang="ts">
import Icon from "../ui/Icon.vue";
import Slider from "../ui/Slider.vue";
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
  pause,
  stopSong,
  seek,
  setVolume,
  setSpeed,
  progress,
  speed,
  volume,
} = useAudioPlayer();
const { url: filterUrl } = useSketchFilter({ color: "var(--surface)" });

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
  padding: 0.5rem;
  border-radius: 9999px;
  display: flex;
  align-items: center;
  gap: 0.5rem;
  filter: var(--filter-url);
}

.music-deco {
  position: absolute;
  left: -26px;
  top: -16px;
  color: var(--theme-color);
}

.title {
  position: absolute;
  top: -1.25rem;
  padding: 0.3rem 0.5rem;
  border-radius: 4px;
  left: -0.15rem;
  font-size: 1rem;
  overflow-wrap: anywhere;
  margin-left: 16px;
  background: hsl(from var(--theme-color) h 100% 5%);
  box-shadow: inset 0 0 4px hsla(from var(--theme-color) h 90% 90% / 0.25);
  text-shadow:
    1px 1px 2px #0000003d,
    0 0 4px var(--theme-color);
  color: hsl(from var(--theme-color) h 90% 90%);
  > span {
    animation: flicker 0.1s infinite;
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

.slider-popover {
  position: fixed;
  inset: auto;
  bottom: calc(anchor(top) + 1rem);
  left: anchor(center);
  transform: translateX(-50%);
  box-sizing: border-box;
  width: 4.5rem;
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

  span {
    font-size: 0.875rem;
    white-space: nowrap;
  }
}

.volume-popover {
  position-anchor: --audio-volume;
}

.speed-popover {
  position-anchor: --audio-speed;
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
</style>
