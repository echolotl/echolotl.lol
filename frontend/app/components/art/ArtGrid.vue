<template>
  <div v-if="artworks.length > 0" class="art-grid-wrapper">
    <p v-if="!initialLayoutReady" class="loading" role="status">
      <Icon icon="loading" size="24px" /> Loading artwork...
    </p>
    <div
      ref="grid"
      class="art-grid"
      :class="{
        'masonry-ready': masonryReady,
        'is-loading': !initialLayoutReady,
      }"
      :aria-busy="!initialLayoutReady"
      :style="
        masonryReady ? { height: `${masonryLayout.height}px` } : undefined
      "
    >
      <div
        v-for="(artwork, index) in artworks"
        :key="artwork.slug"
        class="art-grid-cell"
        :style="masonryReady ? masonryLayout.cells[index] : undefined"
      >
        <ArtItem
          :artwork="artwork"
          :show-metadata="showMetadata"
          :show-character-badge="showCharacterBadge"
          :outline-color="outlineColor"
          @dimensions="aspectRatios.set(artwork.slug, $event)"
          @age-gate="openAgeGate(artwork.slug)"
        />
      </div>
    </div>
    <AgeGateModal
      v-model="ageGateOpen"
      @confirm="onAgeConfirmed"
      @deny="pendingSlug = null"
    />
  </div>
  <p
    v-else
    style="color: var(--text-secondary); text-align: center; width: 100%"
  >
    No artworks found! Try adjusting your filters?
  </p>
</template>

<script setup lang="ts">
import type {
  Art,
  ArtArchiveEntry,
  ArtAudio,
  ArtAudioArchiveEntry,
} from "~~/types";
import ArtItem from "~/components/art/ArtItem.vue";
import AgeGateModal from "~/components/art/AgeGateModal.vue";
import Icon from "~/components/ui/Icon.vue";
import { useAgeVerification } from "../../composables/useAgeVerification";
import { calculateMasonry } from "~/utils/art";

const props = defineProps<{
  artworks: (Art | ArtArchiveEntry | ArtAudio | ArtAudioArchiveEntry)[];
  showMetadata?: boolean;
  showCharacterBadge?: boolean;
  outlineColor?: string;
}>();

const { init } = useAgeVerification();
const grid = ref<HTMLElement | null>(null);
const gridWidth = ref(0);
const aspectRatios = reactive(new Map<string, number>());
const initialLayoutReady = ref(false);
let observer: ResizeObserver | undefined;
const masonryReady = computed(
  () => initialLayoutReady.value && gridWidth.value > 0,
);
watchEffect(() => {
  if (
    !initialLayoutReady.value &&
    gridWidth.value > 0 &&
    props.artworks.length > 0 &&
    props.artworks.every((artwork) => aspectRatios.has(artwork.slug))
  ) {
    initialLayoutReady.value = true;
  }
});
const masonryLayout = computed(() => {
  return calculateMasonry(
    gridWidth.value,
    props.artworks.map((artwork) => aspectRatios.get(artwork.slug) ?? 1),
  );
});

function observeGrid() {
  observer?.disconnect();
  gridWidth.value = 0;
  if (grid.value) observer?.observe(grid.value);
}

onMounted(() => {
  init();
  observer = new ResizeObserver((entries) => {
    const entry = entries[0];
    if (entry) gridWidth.value = entry.contentRect.width;
  });
  observeGrid();
});

watch(grid, observeGrid, { flush: "post" });
onBeforeUnmount(() => observer?.disconnect());

const ageGateOpen = ref(false);
const pendingSlug = ref<string | null>(null);

function openAgeGate(slug: string) {
  pendingSlug.value = slug;
  ageGateOpen.value = true;
}

function onAgeConfirmed() {
  if (pendingSlug.value) navigateTo(`/art/${pendingSlug.value}`);
  pendingSlug.value = null;
}
</script>

<style scoped lang="scss">
.art-grid-wrapper {
  position: relative;
}

.loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  padding: 2rem;
  color: var(--text-secondary);
}

.art-grid {
  position: relative;
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(min(180px, 100%), 1fr));
  gap: 16px;
  justify-content: center;
}

.art-grid.is-loading {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  visibility: hidden;
}

.art-grid.masonry-ready {
  display: block;

  .art-grid-cell {
    position: absolute;
    top: 0;
    left: 0;

    &:hover,
    &:focus-within {
      z-index: 1;
    }
  }
}
</style>
