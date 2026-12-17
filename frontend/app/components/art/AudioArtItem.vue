<template>
  <button
    type="button"
    class="audio-art-item"
    :aria-label="`${isPlaying ? 'Pause' : 'Play'} audio artwork: ${props.artwork.title}`"
    @click="onClick"
    :style="{ '--filter-url': filterUrl }"
  >
    <Icon class="bg-deco" size="4rem" icon="music-note" />
    <Icon
      class="bg-deco play"
      size="3rem"
      :icon="isPlaying ? 'pause' : 'play'"
    />
    <div class="info lotl-font">
      <div class="title">{{ props.artwork.title }}</div>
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
  background: var(--surface);
  border-radius: 8px;
  width: 100%;
  aspect-ratio: 2;
  overflow: hidden;
  border: none;
  box-shadow: inset 0 0 16px var(--distant);
  .bg-deco {
    position: absolute;
    font-size: 4rem;
    color: var(--background);
    right: 1rem;
    top: 1rem;
    &.play {
      top: 1.3rem;
      right: 1.3rem;
      display: none;
    }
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

  .duration {
    font-size: var(--small-text);
    color: var(--text-secondary);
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
</style>
