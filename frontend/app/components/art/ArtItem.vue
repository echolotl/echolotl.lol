<template>
  <div
    style="position: relative; display: flex; justify-content: center"
    class="art-item-container"
    :style="{ '--filter-url': filterUrl }"
  >
    <component
      :is="isAudioArt ? 'div' : NuxtLink"
      v-bind="!isAudioArt ? { to: `/art/${artwork.slug}` } : {}"
      class="art-item"
      :class="{ interacted: hasInteracted }"
      :aria-label="
        isAudioArt
          ? `Audio artwork: ${artwork.title}`
          : `View Artwork: ${artwork.title}`
      "
      :role="isAudioArt ? 'group' : undefined"
      @click="onClick"
      @mouseenter="hasInteracted = true"
      @focusin="hasInteracted = true"
    >
      <div v-if="isAudioArt" class="image" :title="artwork.title">
        <div class="image-outline" aria-hidden="true"></div>
        <div class="image-layer">
          <div
            class="image-content"
            :class="{ 'has-metadata': showMetadata && hasMetadata }"
            :style="{
              aspectRatio: '2',
              '--metadata-width': `${metadataCount * 24 + 8}px`,
            }"
          >
            <AudioArtItem
              :artwork="artwork as ArtAudio"
              @dimensions="emit('dimensions', $event)"
            />
          </div>
        </div>
      </div>
      <div v-else class="image" :title="artwork.title">
        <div class="image-outline" aria-hidden="true"></div>
        <div class="image-layer">
          <div
            class="image-content"
            :class="{ 'has-metadata': showMetadata && hasMetadata }"
            :style="{
              aspectRatio: !imageLoaded || imageLoadError ? '1' : undefined,
              '--metadata-width': `${metadataCount * 24 + 8}px`,
            }"
          >
            <img
              v-if="imageSource && !imageLoadError"
              ref="imageElement"
              :src="imageSource"
              :class="{ blurred: hasNsfw }"
              alt=""
              @load="onImageLoad"
              @error="onImageError"
            />
            <span v-else class="image-error lotl-font">error :(</span>
          </div>
        </div>
      </div>
      <div v-if="showMetadata && hasMetadata" class="metadata">
        <div v-if="isAudioArt" class="metadata-icon" title="Audio Artwork">
          <Icon icon="music-note" />
        </div>
        <div
          v-if="artwork.character && showCharacterBadge"
          class="metadata-icon"
          title="Character"
        >
          <Icon icon="character" />
        </div>
        <div v-if="artwork.pinned" class="metadata-icon" title="Pinned">
          <Icon icon="pin" />
        </div>
        <div v-if="hasSketch" class="metadata-icon" title="Sketch">
          <Icon icon="sketch" />
        </div>
        <div v-if="hasVariants" class="metadata-icon" title="Has Variants">
          <Icon icon="layers" />
        </div>
        <div
          v-if="hasMultipleImages"
          class="metadata-icon"
          title="Multiple Images"
        >
          <Icon icon="images" />
        </div>
        <div
          v-if="!isEcholotlArtwork(props.artwork)"
          class="metadata-icon"
          title="Non-echolotl Artwork"
        >
          <Icon icon="other" />
        </div>
        <div v-if="hasNsfw" class="metadata-icon" title="NSFW Content">
          <Icon icon="r18" />
        </div>
      </div>
    </component>
  </div>
</template>

<script setup lang="ts">
import type {
  Art,
  ArtArchiveEntry,
  ArtAudio,
  ArtAudioArchiveEntry,
} from "~~/types";
import Icon from "~/components/ui/Icon.vue";
import AudioArtItem from "~/components/art/AudioArtItem.vue";
import { useAgeVerification } from "../../composables/useAgeVerification.js";
import { NuxtLink } from "#components";

const props = defineProps<{
  artwork: Art | ArtArchiveEntry | ArtAudio | ArtAudioArchiveEntry;
  showMetadata?: boolean;
  showCharacterBadge?: boolean;
  /** Concrete color for the hover border; defaults to the primary color. */
  outlineColor?: string;
}>();

const emit = defineEmits<{
  (e: "age-gate"): void;
  (e: "dimensions", heightPerWidth: number): void;
}>();

const hasInteracted = ref(false);
const imageLoadError = ref(false);
const imageLoaded = ref(false);
const imageElement = ref<HTMLImageElement | null>(null);
const isAudioArt = computed(() => "audio_url" in props.artwork);
const audioSource = computed(() =>
  "audio_url" in props.artwork ? props.artwork.audio_url : undefined,
);
const imageSource = computed(() => {
  if ("imageSource" in props.artwork) return props.artwork.imageSource;
  if ("audio_url" in props.artwork)
    return props.artwork.cover_thumbnail_url || props.artwork.cover_image_url;
  const image = props.artwork.images[0];
  if (!image) return undefined;
  return image.thumbnail_url || image.image_url;
});
const hasSketch = computed(
  () => "sketch" in props.artwork && !!props.artwork.sketch,
);
const hasNsfw = computed(() => "nsfw" in props.artwork && !!props.artwork.nsfw);
const metadataCount = computed(
  () =>
    [
      props.artwork.character && props.showCharacterBadge,
      props.artwork.pinned,
      hasSketch.value,
      isAudioArt.value,
      hasVariants.value,
      hasMultipleImages.value,
      !isEcholotlArtwork(props.artwork),
      hasNsfw.value,
    ].filter(Boolean).length,
);
const hasMetadata = computed(() => metadataCount.value > 0);
watch(imageSource, () => {
  if (isAudioArt.value) return;
  imageLoadError.value = false;
  imageLoaded.value = false;
  emit("dimensions", 1);
});

function onImageLoad() {
  const image = imageElement.value;
  if (!image || !image.naturalWidth || !image.naturalHeight) return;
  imageLoaded.value = true;
  emit("dimensions", image.naturalHeight / image.naturalWidth);
}

function onImageError() {
  imageLoadError.value = true;
  emit("dimensions", 1);
}

onMounted(() => {
  if (isAudioArt.value) return;
  if (!imageSource.value) {
    onImageError();
  } else if (imageElement.value?.complete) {
    if (imageElement.value.naturalWidth) onImageLoad();
    else onImageError();
  }
});
const { verified } = useAgeVerification();
const locked = computed(() => hasNsfw.value && !verified.value);

function onClick(event: MouseEvent) {
  if (!locked.value) return;
  event.preventDefault();
  emit("age-gate");
}
const { url: filterUrl } = useSketchFilter(() => ({
  color: props.outlineColor,
}));

const hasVariants = computed(() => {
  if ("firstImageHasVariants" in props.artwork)
    return props.artwork.firstImageHasVariants;
  if ("audio_url" in props.artwork) {
    if ("hasVariants" in props.artwork) return props.artwork.hasVariants;
    return !!props.artwork.variants?.length;
  }
  return (props.artwork.images?.[0]?.variants?.length || 0) > 0;
});

const hasMultipleImages = computed(() => {
  if ("hasGallery" in props.artwork) return props.artwork.hasGallery;
  if ("audio_url" in props.artwork) return false;
  return (props.artwork.images?.length || 0) > 1;
});
</script>

<style scoped lang="scss">
@use "~/assets/styles/util" as *;

.art-item {
  display: flex;
  position: relative;
  flex-direction: column;
  align-items: center;
  text-decoration: none;
  color: inherit;
  width: 100%;
  transform-origin: center;
  transition: transform 0.3s ease-out;
  will-change: transform filter;

  & .image {
    width: 100%;
    position: relative;
  }

  .image-outline {
    position: absolute;
    inset: -12px;
    padding: 12px;
    border-radius: calc(0.5rem + 12px);
    mask:
      linear-gradient(#000 0 0) content-box,
      linear-gradient(#000 0 0) border-box;
    mask-composite: exclude;
    pointer-events: none;

    // Keep only the outside of the filtered outline.
    &::before {
      content: "";
      position: absolute;
      inset: 12px;
      box-sizing: border-box;
      border: 1px solid var(--theme-color);
      border-radius: 0.5rem;
      opacity: 0;
      pointer-events: none;
    }
  }

  .image-content {
    position: relative;
    overflow: hidden;
    border-radius: 0.5rem;
    background-color: var(--surface);

    &.has-metadata {
      clip-path: polygon(
        0 0,
        100% 0,
        100% calc(100% - 28px),
        calc(100% - var(--metadata-width) + 8px) calc(100% - 28px),
        calc(100% - var(--metadata-width) + 4.5px) calc(100% - 27.5px),
        calc(100% - var(--metadata-width) + 2px) calc(100% - 26px),
        calc(100% - var(--metadata-width) + 0.5px) calc(100% - 23.5px),
        calc(100% - var(--metadata-width)) calc(100% - 20px),
        calc(100% - var(--metadata-width)) 100%,
        0 100%
      );
      clip-path: shape(
        from 0 0,
        line to 100% 0,
        line to 100% calc(100% - 28px),
        line to calc(100% - var(--metadata-width) + 8px) calc(100% - 28px),
        curve to calc(100% - var(--metadata-width)) calc(100% - 20px) with
          calc(100% - var(--metadata-width)) calc(100% - 28px),
        line to calc(100% - var(--metadata-width)) 100%,
        line to 0 100%,
        close
      );
    }
  }

  img {
    width: 100%;
    height: auto;
    display: block;
    will-change: transform filter;

    &.blurred {
      filter: url(#tiled);
    }
  }

  &:hover,
  &:focus-within {
    transform: scale(1.1);

    .metadata {
      color: var(--background);
      background-color: var(--theme-color);
    }
  }

  &.interacted:not(:hover):not(:focus-within) {
    animation: bounceInScale 0.3s;
  }
}

.image-error {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
  padding: 1rem;
  color: var(--red);
  text-align: center;
}
.art-item-container {
  &:hover,
  &:focus-within {
    .image-outline::before {
      filter: var(--filter-url);
      opacity: 1;
    }
  }
}
.metadata {
  position: absolute;
  display: flex;
  color: var(--theme-color);
  align-items: flex-start;
  justify-content: left;
  transition: filter 0.2s ease;
  z-index: 2;
  width: auto;
  height: auto;
  padding-left: 4px;
  padding-top: 4px;
  padding-right: 4px;
  right: 0;
  bottom: 0;
  pointer-events: none;
  border-radius: 0.5rem 0 0 0;

  &-icon {
    display: flex;
    pointer-events: auto;
  }
}

@keyframes bounceInScale {
  0%,
  100% {
    transform: scale(1);
  }
  50% {
    transform: scale(0.975);
  }
}
</style>
