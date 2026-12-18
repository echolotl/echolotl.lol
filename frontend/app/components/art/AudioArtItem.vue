<template>
  <button
    type="button"
    class="audio-art-item"
    :class="{ 'is-playing': isPlaying, light: theme }"
    :aria-label="`${isPlaying ? 'Pause' : 'Play'} audio artwork: ${props.artwork.title}`"
    @click="onClick"
    :style="{ '--filter-url': filterUrl }"
  >
    <div class="info five-x-seven-font">
      <div class="title" :title="props.artwork.title">
        {{ props.artwork.title }}
      </div>
      <div v-if="duration !== null" class="duration">
        {{ formatDuration(duration) }}
      </div>
      <div v-else class="duration">-:--</div>
    </div>
  </button>
  <audio
    ref="audioElement"
    :src="props.artwork.audio_url"
    preload="metadata"
    aria-hidden="true"
    @loadedmetadata="updateDuration"
    @durationchange="updateDuration"
  />
</template>

<script setup lang="ts">
import type { ArtAudio } from "~~/types/index.ts";
import Icon from "../ui/Icon.vue";
import { useAudioPlayer } from "~/composables/useAudioPlayer";
import { formatDuration } from "@echolotl/utils";

const props = defineProps<{ artwork: ArtAudio }>();

const emit = defineEmits<{
  (event: "dimensions", heightPerWidth: number): void;
}>();

const duration = ref<number | null>(null);
const audioElement = ref<HTMLAudioElement | null>(null);
const isSelected = computed(
  () => currentlyPlaying?.value?.audio_url === props.artwork.audio_url,
);
const isPlaying = computed(() => isSelected.value && !paused.value);

const { playSong, pause, paused, currentlyPlaying } = useAudioPlayer();
const { url: filterUrl } = useSketchFilter({ color: "var(--theme-color)" });
const { theme } = useTheme();

function updateDuration() {
  const audioDuration = audioElement.value?.duration;
  duration.value =
    audioDuration !== undefined && Number.isFinite(audioDuration)
      ? audioDuration
      : null;
}

function onClick() {
  if (isSelected.value && !paused.value) {
    pause();
  } else {
    playSong(props.artwork);
  }
}

onMounted(() => {
  emit("dimensions", 1 / 2);
  updateDuration();
});
</script>

<style scoped lang="scss">
.audio-art-item {
  display: flex;
  position: relative;
  flex-direction: column;
  padding: 0;
  font: inherit;
  text-align: left;
  cursor: pointer;
  text-decoration: none;
  color: inherit;
  background-color: hsl(from var(--theme-color) h 100% 5%);
  border-radius: 8px;
  width: 100%;
  aspect-ratio: 2;
  overflow: hidden;
  border: none;
  box-shadow: inset 0 0 4px hsla(from var(--theme-color) h 90% 90% / 0.25);
  text-shadow:
    1px 1px 2px #0000003d,
    0 0 4px var(--theme-color);
  color: hsl(from var(--theme-color) h 90% 90%);
  &.light {
    background-color: hsl(from var(--theme-color) h 66% 25%);
    box-shadow: inset 0 0 4px hsla(from var(--theme-color) h 100% 75% / 0.75);
  }
  &.is-playing {
    &::before {
      animation: scroll-bars 2s steps(1, end) infinite;
    }
  }
  &::after {
    content: "";
    display: block;
    position: absolute;
    bottom: 6px;
    left: 50%;
    transform: translateX(-50%);
    width: 93%;
    background: linear-gradient(
      to top,
      hsla(from var(--theme-color) h 90% 25% / 0.25),
      transparent
    );
    z-index: 0;
    height: 50%;
    border-radius: 4px;
    background-blend-mode: plus-lighter;
  }
  &::before {
    content: "";
    mask-image: url("/images/audio-bars.webp");
    background: linear-gradient(to bottom, var(--theme-color), transparent);
    position: absolute;
    mask-repeat: repeat-x;
    mask-position: 0 0;
    mask-size: 115px 64px;
    opacity: 0.25;
    width: 90%;
    height: 64px;
    bottom: 12px;
    left: 20%;
  }
  .info {
    position: absolute;
    top: 0;
    left: 0;
    padding: 0.75rem;
    width: calc(100% - 1.5rem);
    height: calc(100% - 1.5rem);
    display: flex;
    align-items: flex-start;
    justify-content: flex-start;
    flex-direction: column;
    gap: 0.25rem;
  }

  .title {
    display: -webkit-box;
    overflow: hidden;
    line-height: 1.2;
    overflow-wrap: anywhere;
    -webkit-box-orient: vertical;
    -webkit-line-clamp: 2;
  }

  .duration {
    font-size: var(--small-text);
    opacity: 0.75;
  }

  &:hover,
  &:focus-visible {
    box-shadow: inset 0 0 16px var(--primary);
    filter: var(--filter-url);
    .info .title {
      color: var(--primary);
    }
    .bg-deco {
      &.play {
        display: block;
      }
      &:not(.play) {
        display: none;
      }
    }
  }
}

@keyframes scroll-bars {
  0% {
    mask-position: 0 0;
  }
  14.285714% {
    mask-position: 18px 0;
  }
  28.571429% {
    mask-position: 34px 0;
  }
  42.857143% {
    mask-position: 50px 0;
  }
  57.142857% {
    mask-position: 67px 0;
  }
  71.428571% {
    mask-position: 84px 0;
  }
  85.714286% {
    mask-position: 101px 0;
  }
  100% {
    mask-position: 115px 0;
  }
}
</style>
