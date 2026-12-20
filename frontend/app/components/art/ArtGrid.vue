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
    <div
      v-if="sorted && currentArtwork && sorted !== 'whatever'"
      class="timeline-rail"
    >
      <aside class="timeline" aria-label="Current artwork date">
        <div class="timeline-marker">
          <template v-if="sorted === 'created' || sorted === 'added'">
            <time v-if="currentTimelineDate" :datetime="currentTimelineDate">
              {{ formatTimelineDate(currentTimelineDate) }}
            </time>
          </template>
          <template v-else-if="sorted === 'alphabetical'">
            <span class="timeline-letter">
              {{ currentArtwork.title?.[0] ?? "" }}
            </span>
          </template>
        </div>
      </aside>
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
  SortBy,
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
  sorted?: SortBy;
}>();

const { init } = useAgeVerification();
const grid = ref<HTMLElement | null>(null);
const gridWidth = ref(0);
const aspectRatios = reactive(new Map<string, number>());
const initialLayoutReady = ref(false);
let observer: ResizeObserver | undefined;
let timelineFrame: number | undefined;
const currentArtwork = ref<(typeof props.artworks)[number]>();
const currentTimelineDate = computed(() => {
  if (
    !currentArtwork.value &&
    (props.sorted == "created" || props.sorted == "added")
  )
    return undefined;
  const date =
    props.sorted === "created"
      ? currentArtwork.value?.created_at
      : props.sorted === "added"
        ? currentArtwork.value?.modified_at
        : undefined;
  return typeof date === "string" ? date : undefined;
});
const masonryReady = computed(
  () => initialLayoutReady.value && gridWidth.value > 0,
);
watchEffect(() => {
  if (
    !initialLayoutReady.value &&
    gridWidth.value > 0 &&
    props.artworks.length > 0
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

function updateTimeline() {
  timelineFrame = undefined;
  if (!props.sorted || !grid.value) return;

  const activationLine = window.innerHeight * 0.45;
  const cells = Array.from(grid.value.children);
  const currentIndex = props.artworks.findIndex(
    (artwork) => artwork.slug === currentArtwork.value?.slug,
  );
  const currentCell = cells[currentIndex];
  if (currentCell) {
    const { top, bottom } = currentCell.getBoundingClientRect();
    if (top <= activationLine && bottom >= activationLine) return;
  }

  const gridCenter =
    grid.value.getBoundingClientRect().left + grid.value.clientWidth / 2;
  let closestIndex = -1;
  let closestDistance = Infinity;
  for (const [index, cell] of cells.entries()) {
    const rect = cell.getBoundingClientRect();
    if (rect.top > activationLine || rect.bottom < activationLine) continue;

    const distance = Math.abs(rect.left + rect.width / 2 - gridCenter);
    if (distance < closestDistance) {
      closestDistance = distance;
      closestIndex = index;
    }
  }
  if (closestIndex >= 0) {
    currentArtwork.value = props.artworks[closestIndex];
  }
}

function scheduleTimelineUpdate() {
  if (!props.sorted || timelineFrame !== undefined) return;
  timelineFrame = requestAnimationFrame(updateTimeline);
}

function formatTimelineDate(date: string) {
  return new Intl.DateTimeFormat("en-US", {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(date));
}

onMounted(() => {
  init();
  observer = new ResizeObserver((entries) => {
    const entry = entries[0];
    if (entry) gridWidth.value = entry.contentRect.width;
    scheduleTimelineUpdate();
  });
  observeGrid();
  if (props.sorted) {
    window.addEventListener("scroll", scheduleTimelineUpdate, {
      passive: true,
    });
    window.addEventListener("resize", scheduleTimelineUpdate);
    scheduleTimelineUpdate();
  }
});

watch(grid, observeGrid, { flush: "post" });
watch(
  [() => props.artworks, masonryLayout, () => props.sorted],
  scheduleTimelineUpdate,
  { flush: "post" },
);
onBeforeUnmount(() => {
  observer?.disconnect();
  window.removeEventListener("scroll", scheduleTimelineUpdate);
  window.removeEventListener("resize", scheduleTimelineUpdate);
  if (timelineFrame !== undefined) cancelAnimationFrame(timelineFrame);
});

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

.timeline-rail {
  position: absolute;
  top: 0;
  bottom: 0;
  left: calc(100% + 1rem);
  width: 6.5rem;
  pointer-events: none;
  border-left: 2px dotted var(--surface);
}

.timeline {
  position: sticky;
  top: 40vh;
  height: max-content;
  width: max-content;
  display: flex;
  align-items: center;
  text-align: left;
  color: var(--text-secondary);
}

.timeline-marker {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 0.1rem;
  padding: 0.3rem 0.5rem 0.3rem 0.75rem;
  border-radius: 0 4px 4px 0;
  font-size: var(--small-text);
  width: max-content;
  font-weight: bold;

  &::before {
    content: "";
    position: absolute;
    z-index: 1;
    left: -0.659rem;
    width: 1rem;
    height: 0.25rem;
    border-radius: 9999px;
    top: 0.78rem;
    background: var(--primary);
    transform: translateY(-50%);
    border: 2px solid var(--background);
  }
}

.timeline-label {
  color: var(--text-secondary);
  font-size: var(--very-small-text);
  font-weight: normal;
  text-transform: uppercase;
}

.timeline-letter {
  display: inline-block;
  text-transform: uppercase;
}

@media (max-width: 1450px) {
  .timeline-rail {
    display: none;
  }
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
