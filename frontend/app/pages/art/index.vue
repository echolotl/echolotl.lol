<template>
  <div class="art-page">
    <h1 class="art-title">Artchive</h1>
    <ActivityHeatmap :data="artActivityData" />

    <div v-if="pinnedArtworks.length > 0" class="section-header">
      <h2 class="section-title">
        <Icon icon="pin" style="color: var(--text)" size="30px" />
        <span class="lotl-font" style="font-size: 1.2em">Pinned</span>
      </h2>
    </div>
    <ArtGrid :artworks="pinnedArtworks" />
    <div class="section-header section-header-with-filter">
      <div class="section-title-group">
        <h2 class="section-title">
          <span class="lotl-font" style="font-size: 1.2em">All</span>
        </h2>
      </div>
      <button
        id="filter-button"
        popovertarget="filter-popover"
        :class="{
          filled:
            filters.sketches ||
            filters.nsfw ||
            filters.characterArt ||
            filters.generalArt ||
            filters.gallery ||
            filters.variants ||
            filters.music ||
            filters.title ||
            tagInput.trim() !== '' ||
            filters.tags.length > 0 ||
            excludedMetadataFilters.length > 0,
        }"
        class="round"
      >
        <Icon
          :icon="
            filters.title && activeFilters.length === 1
              ? 'search'
              : 'parameters'
          "
          size="1.2lh"
        />
        {{ filtersToText || "Filters" }}
      </button>
      <div id="filter-popover" popover="auto" anchor="filter-button">
        <div class="filter-controls">
          <div class="filter-column">
            <fieldset>
              <legend>TYPE</legend>
              <label :class="{ selected: filters.generalArt }">
                <input
                  type="checkbox"
                  :checked="filters.generalArt"
                  @click.prevent="toggleArtworkTypeFilter('generalArt')"
                />
                General
                <Icon icon="art" />
              </label>
              <label :class="{ selected: filters.characterArt }">
                <input
                  type="checkbox"
                  :checked="filters.characterArt"
                  @click.prevent="toggleArtworkTypeFilter('characterArt')"
                />
                Character
                <Icon icon="character" />
              </label>
            </fieldset>
            <hr />
            <fieldset>
              <legend>METADATA</legend>
              <label
                :class="{
                  selected: filters.sketches,
                  'anti-filter': isMetadataFilterExcluded('sketches'),
                }"
              >
                <input
                  type="checkbox"
                  :checked="filters.sketches"
                  :indeterminate="isMetadataFilterExcluded('sketches')"
                  @click.prevent="cycleMetadataFilter('sketches')"
                />
                Sketches
                <Icon icon="sketch" />
              </label>
              <label
                :class="{
                  selected: filters.gallery,
                  'anti-filter': isMetadataFilterExcluded('gallery'),
                }"
              >
                <input
                  type="checkbox"
                  :checked="filters.gallery"
                  :indeterminate="isMetadataFilterExcluded('gallery')"
                  @click.prevent="cycleMetadataFilter('gallery')"
                />
                Has Gallery
                <Icon icon="images" />
              </label>
              <label
                :class="{
                  selected: filters.variants,
                  'anti-filter': isMetadataFilterExcluded('variants'),
                }"
              >
                <input
                  type="checkbox"
                  :checked="filters.variants"
                  :indeterminate="isMetadataFilterExcluded('variants')"
                  @click.prevent="cycleMetadataFilter('variants')"
                />
                Has Variants
                <Icon icon="layers" />
              </label>
              <label
                :class="{
                  selected: filters.music,
                  'anti-filter': isMetadataFilterExcluded('music'),
                }"
              >
                <input
                  type="checkbox"
                  :checked="filters.music"
                  :indeterminate="isMetadataFilterExcluded('music')"
                  @click.prevent="cycleMetadataFilter('music')"
                />
                Music
                <Icon icon="music-note" />
              </label>
            </fieldset>
          </div>
          <div class="filter-column">
            <fieldset>
              <legend>SEARCH</legend>
              <div class="search-section">
                <div class="search-wrapper">
                  <label class="sr-only" for="art-title-search">
                    Search artwork by name
                  </label>
                  <input
                    id="art-title-search"
                    type="text"
                    v-model="filters.title"
                    placeholder="Search by name..."
                    autocomplete="off"
                  />
                  <Icon icon="search" style="margin-right: 0.5rem" />
                </div>
                <div class="tag-combobox">
                  <div class="search-wrapper">
                    <label class="sr-only" for="art-tag-search">
                      Search artwork by tag
                    </label>
                    <input
                      id="art-tag-search"
                      type="text"
                      role="combobox"
                      aria-autocomplete="list"
                      aria-controls="art-tag-suggestions"
                      :aria-expanded="tagDropdownOpen"
                      :aria-activedescendant="
                        activeTagIndex >= 0
                          ? `art-tag-option-${activeTagIndex}`
                          : undefined
                      "
                      v-model="tagInput"
                      placeholder="Add tag..."
                      @focus="tagDropdownOpen = true"
                      @input="onTagInput"
                      @blur="onTagInputBlur"
                      @keydown="onTagKeydown"
                      autocomplete="off"
                    />
                    <Icon icon="tag" style="margin-right: 0.5rem" />
                  </div>
                  <ul
                    v-if="tagDropdownOpen && tagSearch.length > 0"
                    id="art-tag-suggestions"
                    class="tag-suggestions"
                    role="listbox"
                    aria-label="Tag suggestions"
                  >
                    <li
                      v-for="(tag, index) in tagSearch"
                      :id="`art-tag-option-${index}`"
                      :key="tag"
                      role="option"
                      :aria-selected="index === activeTagIndex"
                      :class="{ active: index === activeTagIndex }"
                      @mousedown.prevent
                      @click="addTag(tag)"
                      @mousemove="activeTagIndex = index"
                    >
                      {{ tag }}
                    </li>
                  </ul>
                  <div
                    v-else-if="tagDropdownOpen && tagInput.trim() !== ''"
                    class="tag-suggestions empty"
                  >
                    No matching tags found.
                  </div>
                </div>
                <div v-if="filters.tags.length > 0" class="tag-filter-chips">
                  <Tag
                    v-for="tag in filters.tags"
                    :key="tag"
                    clickable
                    :aria-label="`Remove tag ${tag}`"
                    @click="removeTag(tag)"
                  >
                    {{ tag }}
                    <Icon icon="close" size="1em" style="margin-left: 0.1rem" />
                  </Tag>
                </div>
              </div>
            </fieldset>
            <hr />
            <fieldset>
              <legend>TOGGLES</legend>
              <label>
                <input
                  type="checkbox"
                  :checked="filters.nsfw"
                  @change="onNsfwToggle"
                />
                Show NSFW
                <Icon icon="r18" />
              </label>
            </fieldset>
            <hr />
            <fieldset>
              <legend>SORTING</legend>
              <label class="no-padding" for="art-sort">
                <span class="sr-only"> Sort artworks </span>
                <select id="art-sort" v-model="filters.sortBy">
                  <option value="created">Created</option>
                  <option value="added">Modified</option>
                  <option value="alphabetical">Alphabetical</option>
                  <option value="whatever">Whatever</option>
                </select>
              </label>
            </fieldset>
          </div>
        </div>
      </div>
    </div>

    <ArtGrid :artworks="filteredArtworks" show-metadata show-character-badge />
    <SplashText />
    <AgeGateModal v-model="ageGateOpen" @confirm="filters.nsfw = true" />
  </div>
</template>

<script setup lang="ts">
import Icon from "~/components/ui/Icon.vue";
import Tag from "~/components/ui/Tag.vue";
import SplashText from "~/components/ui/SplashText.vue";
import ArtGrid from "~/components/art/ArtGrid.vue";
import AgeGateModal from "~/components/art/AgeGateModal.vue";
import { useAgeVerification } from "../../composables/useAgeVerification";
import ActivityHeatmap from "~/components/ui/ActivityHeatmap.vue";
import type {
  ArtArchiveEntry,
  ArtAudioArchiveEntry,
} from "~~/types";
import { getArtworks, getAudioArtworks } from "~/utils/art";

/** The sorting options for artworks */
type SortBy = "created" | "added" | "alphabetical" | "whatever";
/** The types of artworks that exist */
type ArtworkTypeFilter = "generalArt" | "characterArt";
type MetadataFilter = "sketches" | "gallery" | "variants" | "music";
const METADATA_FILTERS: MetadataFilter[] = [
  "sketches",
  "gallery",
  "variants",
  "music",
];

/** The filters applied to the artwork list */
interface Filters {
  sortBy: SortBy;
  title: string;
  sketches: boolean;
  nsfw: boolean;
  characterArt: boolean;
  generalArt: boolean;
  gallery: boolean;
  variants: boolean;
  music: boolean;
  tags: string[];
}

const route = useRoute();
const router = useRouter();

/** 
 * Boolean filters are encoded into the query parameters using a bitmask as follows:
 * sketches, nsfw, characterArt, generalArt, gallery, variants, music
 */
const FILTER_BITS: Array<keyof Omit<Filters, "title" | "tags">> = [
  "sketches",
  "nsfw",
  "characterArt",
  "generalArt",
  "gallery",
  "variants",
  "music",
];

/** Utility function to get the tags from the query parameter as strings*/
function parseQueryTags(raw: string | string[] | undefined): string[] {
  if (!raw) return [];
  const str = (Array.isArray(raw) ? raw[0] : raw) ?? "";
  return str
    .split(",")
    .map((t) => t.trim())
    .filter(Boolean);
}

/** Decodes the bitmask from a query parameter into the filters it can */
function decodeBitmask(raw: string | string[] | undefined): Partial<Filters> {
  const num = parseInt((Array.isArray(raw) ? raw[0] : raw) ?? "0", 10);
  if (isNaN(num) || num === 0) return {};
  return Object.fromEntries(
    FILTER_BITS.map((key, i) => [key, Boolean(num & (1 << i))]),
  );
}

/** Encodes the boolean filters into a bitmask  */
function encodeBitmask(val: Partial<Filters>): number {
  return FILTER_BITS.reduce((acc, key, i) => acc | (val[key] ? 1 << i : 0), 0);
}

const queryFilters = decodeBitmask(route.query.f as string | undefined);
const queryExcludedFilters = ref(
  decodeBitmask(route.query.not as string | undefined),
);

const filters = ref<Filters>({
  title: typeof route.query.title === "string" ? route.query.title : "",
  sketches: false,
  nsfw: false,
  generalArt: false,
  gallery: false,
  variants: false,
  music: false,
  sortBy:
    typeof route.query.sort === "string" &&
    ["created", "added", "alphabetical", "whatever"].includes(route.query.sort)
      ? (route.query.sort as SortBy)
      : "created",
  tags: parseQueryTags(route.query.tags as string | undefined),
  ...queryFilters,
  characterArt: queryFilters.generalArt
    ? false
    : (queryFilters.characterArt ?? false),
});


watch(
  [filters, queryExcludedFilters],
  ([val, excluded]: [Filters, Partial<Filters>]) => {
    const query: Record<string, string> = {};
    if (val.title) query.title = val.title;
    if (val.tags.length > 0) query.tags = val.tags.join(",");
    if (val.sortBy !== "created") query.sort = val.sortBy;
    const excludedBitmask = encodeBitmask(excluded);
    if (excludedBitmask !== 0) query.not = String(excludedBitmask);
    const bitmask = encodeBitmask(val);
    if (bitmask !== 0) query.f = String(bitmask);
    router.replace({ query });
  },
  { deep: true },
);

const tagInput = ref("");
const tagDropdownOpen = ref(false);

const ageGateOpen = ref(false);
const { verified, init, isVerified } = useAgeVerification();

// An NSFW filter restored from the URL must not bypass the age check
const showNsfw = computed(() => filters.value.nsfw && verified.value);

onMounted(() => {
  init();
  if (filters.value.nsfw && !verified.value) filters.value.nsfw = false;
});

function onNsfwToggle(event: Event) {
  const input = event.target as HTMLInputElement;
  if (!input.checked || isVerified()) {
    filters.value.nsfw = input.checked;
    return;
  }
  input.checked = false;
  ageGateOpen.value = true;
}

function toggleArtworkTypeFilter(filter: ArtworkTypeFilter) {
  const otherFilter = filter === "generalArt" ? "characterArt" : "generalArt";
  filters.value[filter] = !filters.value[filter];
  filters.value[otherFilter] = false;
}

function isMetadataFilterExcluded(filter: MetadataFilter): boolean {
  return !!queryExcludedFilters.value[filter];
}

function cycleMetadataFilter(filter: MetadataFilter) {
  if (filters.value[filter]) {
    filters.value[filter] = false;
    queryExcludedFilters.value[filter] = true;
  } else if (isMetadataFilterExcluded(filter)) {
    delete queryExcludedFilters.value[filter];
  } else {
    filters.value[filter] = true;
  }
}

const allKnownTags = computed(() => {
  const tagSet = new Set<string>();
  for (const artwork of allArtworks.value || []) {
    for (const tag of artwork.tags || []) {
      tagSet.add(tag);
    }
  }
  return [...tagSet].sort();
});

const tagSearch = computed(() => {
  const search = tagInput.value.trim().toLowerCase();
  return allKnownTags.value.filter(
    (tag: string) =>
      !filters.value.tags.includes(tag) &&
      (search === "" || tag.toLowerCase().includes(search)),
  );
});

const activeTagIndex = ref(-1);

function addTag(tag: string) {
  if (!filters.value.tags.includes(tag)) {
    filters.value.tags.push(tag);
  }
  tagInput.value = "";
  activeTagIndex.value = -1;
}

function removeTag(tag: string) {
  filters.value.tags = filters.value.tags.filter((t: string) => t !== tag);
}

function onTagInput() {
  tagDropdownOpen.value = true;
  activeTagIndex.value = tagSearch.value.length > 0 ? 0 : -1;
}

function onTagInputBlur() {
  tagDropdownOpen.value = false;
  activeTagIndex.value = -1;
}

function onTagKeydown(event: KeyboardEvent) {
  const count = tagSearch.value.length;
  switch (event.key) {
    case "ArrowDown":
      event.preventDefault();
      tagDropdownOpen.value = true;
      if (count > 0) activeTagIndex.value = (activeTagIndex.value + 1) % count;
      break;
    case "ArrowUp":
      event.preventDefault();
      tagDropdownOpen.value = true;
      if (count > 0)
        activeTagIndex.value = (activeTagIndex.value - 1 + count) % count;
      break;
    case "Enter": {
      event.preventDefault();
      const tag = tagSearch.value[activeTagIndex.value];
      if (tag) addTag(tag);
      break;
    }
    case "Backspace":
      if (tagInput.value === "" && filters.value.tags.length > 0) {
        removeTag(filters.value.tags[filters.value.tags.length - 1]!);
      }
      break;
    case "Escape":
      if (tagDropdownOpen.value) {
        event.stopPropagation();
        tagDropdownOpen.value = false;
      }
      break;
  }
}

const FILTER_NAMES: Record<keyof Omit<Filters, "tags" | "sortBy">, string> = {
  title: "Title",
  sketches: "Sketches",
  nsfw: "NSFW",
  characterArt: "Character Art",
  generalArt: "General Art",
  gallery: "Galleries",
  variants: "Variants",
  music: "Music",
};

const activeFilters = computed(() =>
  (
    Object.keys(FILTER_NAMES) as Array<keyof Omit<Filters, "tags" | "sortBy">>
  ).filter((key) => Boolean(filters.value[key])),
);

const excludedMetadataFilters = computed(() =>
  METADATA_FILTERS.filter(isMetadataFilterExcluded),
);

const filtersToText = computed(() => {
  const tagCount = filters.value.tags.length;
  const filterCount =
    activeFilters.value.length + excludedMetadataFilters.value.length;

  const filterText =
    filterCount === 1
      ? activeFilters.value[0] === "title"
        ? `"${filters.value.title}"`
        : activeFilters.value.length === 1
          ? FILTER_NAMES[activeFilters.value[0] as keyof typeof FILTER_NAMES]
        : `No ${FILTER_NAMES[excludedMetadataFilters.value[0] as keyof typeof FILTER_NAMES]}`
      : filterCount > 1
        ? `${filterCount} Filters`
        : "";
  const tagText =
    tagCount === 1
      ? filters.value.tags[0]
      : tagCount > 1
        ? `${tagCount} Tags`
        : "";

  if (filterText && tagText) return `${filterText} & ${tagText}`;
  return filterText || tagText;
});

const { data: allArtworks } = await useAsyncData(
  "all-art",
  async () => {
    const [artworks, audioArtworks] = await Promise.all([
      getArtworks(),
      getAudioArtworks(),
    ]);

    const artworkEntries: ArtArchiveEntry[] = artworks.map((artwork) => ({
        slug: artwork.slug,
        created_at: artwork.created_at,
        modified_at: artwork.modified_at,
        character: artwork.character,
        related_characters: artwork.related_characters,
        title: artwork.title,
        tags: artwork.tags,
        pinned: artwork.pinned,
        artist: artwork.artist && { name: artwork.artist.name },
        sketch: artwork.sketch,
        nsfw: artwork.nsfw,
        imageSource:
          artwork.images[0]?.thumbnail_url || artwork.images[0]?.image_url,
        hasGallery: artwork.images.length > 1,
        hasVariants: artwork.images.some((image) => !!image.variants?.length),
        firstImageHasVariants: !!artwork.images[0]?.variants?.length,
      }));
    const audioEntries: ArtAudioArchiveEntry[] = audioArtworks.map((audio) => ({
      slug: audio.slug,
      created_at: audio.created_at,
      modified_at: audio.modified_at,
      character: audio.character,
      title: audio.title,
      description: audio.description,
      tags: audio.tags,
      pinned: audio.pinned,
      artist: audio.artist && { name: audio.artist.name },
      bpm: audio.bpm,
      genre: audio.genre,
      audio_url: audio.audio_url,
      variants: audio.variants,
      cover_image_url: audio.cover_image_url,
      cover_thumbnail_url: audio.cover_thumbnail_url,
      imageSource: audio.cover_thumbnail_url || audio.cover_image_url,
      hasVariants: !!audio.variants?.length,
    }));

    return [...artworkEntries, ...audioEntries];
  },
  { server: true },
);

const pinnedArtworks = computed<(ArtArchiveEntry | ArtAudioArchiveEntry)[]>(() =>
  (allArtworks.value || []).filter(
    (artwork: ArtArchiveEntry | ArtAudioArchiveEntry) => artwork.pinned,
  ),
);

const filteredArtworks = computed(() => {
  const artworks = (allArtworks.value || []).filter((artwork) => {
    const relatedCharacters =
      "related_characters" in artwork ? artwork.related_characters : undefined;
    const isSketch = "sketch" in artwork && !!artwork.sketch;
    const isNsfw = "nsfw" in artwork && !!artwork.nsfw;
    const isMusic = "audio_url" in artwork;

    // For each comment it explains why an artwork is filtered out:

    // If the artwork is already shown as pinned, or isn't mine, or is NSFW and we don't want to show NSFW content
    if (
      artwork.pinned ||
      !isEcholotlArtwork(artwork) ||
      (!showNsfw.value && isNsfw)
    ) {
      return false;
    }

    // If the title filter is applied and the artwork's title doesn't match the search query
    const titleSearch = filters.value.title.trim().toLowerCase();
    if (titleSearch && !artwork.title.toLowerCase().includes(titleSearch)) {
      return false;
    }

    // If the sketch filter is applied and not a sketch
    if (
      (filters.value.sketches && !isSketch) ||
      (isMetadataFilterExcluded("sketches") && isSketch)
    ) {
      return false;
    }

    // If the character art filter is applied and the artwork has no character or related characters
    if (
      filters.value.characterArt &&
      !artwork.character &&
      !relatedCharacters?.length
    ) {
      return false;
    }

    // If the general art filter is applied and the artwork has a character or related characters
    if (
      filters.value.generalArt &&
      (artwork.character || relatedCharacters?.length)
    ) {
      return false;
    }

    // If the gallery filter is applied and the artwork doesn't have a gallery, or if the gallery filter is excluded and the artwork has a gallery
    const hasGallery = "hasGallery" in artwork && artwork.hasGallery;
    if (
      (filters.value.gallery && !hasGallery) ||
      (isMetadataFilterExcluded("gallery") && hasGallery)
    ) {
      return false;
    }

    // If the variants filter is applied and the artwork doesn't have variants, or if the variants filter is excluded and the artwork has variants
    const hasVariants =
      "hasVariants" in artwork
        ? artwork.hasVariants
        : "variants" in artwork && !!artwork.variants?.length;
    if (
      (filters.value.variants && !hasVariants) ||
      (isMetadataFilterExcluded("variants") && hasVariants)
    ) {
      return false;
    }

    // If the music filter is applied and this is not audio artwork, or if the music filter is excluded and this is audio artwork
    if (
      (filters.value.music && !isMusic) ||
      (isMetadataFilterExcluded("music") && isMusic)
    ) {
      return false;
    }

    // If the tags filter is applied and the artwork doesn't have all the specified tags
    if (
      filters.value.tags.length > 0 &&
      !filters.value.tags.every((tag: string) => artwork.tags?.includes(tag))
    ) {
      return false;
    }

    return true;
  });

  // ...and now we sort them all by the selected sort option!
  return artworks.sort((firstArtwork, secondArtwork) => {
    switch (filters.value.sortBy) {
      case "created":
        return (
          new Date(secondArtwork.created_at).getTime() -
          new Date(firstArtwork.created_at).getTime()
        );
      case "added":
        return (
          new Date(secondArtwork.modified_at).getTime() -
          new Date(firstArtwork.modified_at).getTime()
        );
      case "alphabetical":
        return firstArtwork.title.localeCompare(secondArtwork.title);
      case "whatever":
        return Math.random() - 0.5;
    }
  });
});

/** Computes art activity data for the graph */
const artActivityData = computed(() => {
  const activitiesByDate: Record<string, { unit: string; count: number }[]> =
    {};
  (allArtworks.value || []).forEach((artwork) => {
    if (!isEcholotlArtwork(artwork)) return;
    // UTC, matching how the art detail page displays created_at; many dates are midnight UTC
    const date = new Date(artwork.created_at).toISOString().slice(0, 10);
    const activities = (activitiesByDate[date] ??= []);
    const art = activities.find((a) => a.unit === "artwork");
    if (art) art.count++;
    else activities.push({ unit: "artwork", count: 1 });
  });
  return {
    activitiesByDate,
    colorsByUnit: { artwork: "var(--primary)" },
  };
});


useSeoMeta({
  title: "Art Archive",
  description: "Explore all of the art created by echolotl!",
  ogTitle: "echolotl's Art Archive",
  ogDescription: "Explore all of the art created by echolotl!",
});
</script>

<style scoped lang="scss">
@use "~/assets/styles/util" as *;
.art-page {
  margin: 0 auto;
  padding: 2rem;
  margin-top: 2rem;
  max-width: 1200px;
  text-align: center;
  @media (max-width: 600px) {
    padding: 1rem;
  }
}

.art-title {
  mask-image: url("/images/art/title.webp");
  mask-size: contain;
  mask-repeat: no-repeat;
  mask-position: center;
  width: 100%;
  height: 100px;
  image-rendering: crisp-edges;
  background-color: var(--text);
}

#filter-button {
  gap: 0.25rem;
  padding: 0.25rem 0.5rem;
}

#filter-popover:popover-open {
  position: absolute;
  display: flex;
  position-area: bottom span-x-start;
  margin: 0.15rem 0;
  border: none;
  padding: 0;
  background: none;
  overflow: visible;
  flex-direction: column;
  > div {
    border: 1px solid var(--distant);
    background: var(--surface);
    padding: 0.5rem;
    width: 430px;
    inset: auto;
  }

  .filter-controls {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 1rem;
  }

  .filter-column {
    flex-direction: column;
    gap: 0.5rem;
  }

  fieldset {
    border: none;
    padding: 0;
    margin: 0;
    display: flex;
    flex-direction: column;
    gap: 0.1rem;
    align-items: flex-start;

    legend {
      margin-bottom: 0.25rem;
      font-size: var(--small-text);
      font-weight: bold;
      text-transform: uppercase;
      color: var(--text-secondary);
      text-align: left;
    }
    label {
      display: flex;
      width: calc(100% - 1rem);
      border-radius: 4px;

      align-items: center;
      justify-content: space-between;
      color: var(--text);
      input[type="checkbox"] {
        display: none;
      }

      &:has(input[type="checkbox"]) {
        cursor: pointer;
      }

      &:hover {
        transition: background-color 0s;
        background-color: var(--foreground);
      }

      &:has(input[type="checkbox"]:checked) {
        background-color: var(--primary);
        color: var(--background);
      }

      &.selected {
        background-color: var(--primary);
        color: var(--background);
      }

      &.anti-filter {
        background-color: var(--foreground);
        color: var(--text-secondary);
        text-decoration: line-through;
      }

      &:not(.no-padding) {
        padding: 0.25rem 0.5rem;
      }

      &.no-padding {
        width: 100%;
      }

      select {
        box-sizing: border-box;
        background: var(--background);
        border: 1px solid var(--distant);
        border-radius: 4px;
        padding: 0.15rem 0.25rem;
        font-size: var(--small-text);
        color: var(--text);
        width: 100%;
        font-family: inherit;
        outline: none;
      }
    }

    .search-section {
      hr {
        margin: 0.25rem 0;
      }
      display: flex;
      flex-direction: column;
      gap: 0.25rem;
    }

    .search-wrapper {
      position: relative;
      width: 100%;
      color: var(--text);
      display: flex;
      flex-direction: row;
      align-items: center;
      gap: 0.5rem;

      input[type="text"] {
        width: 100%;
        box-sizing: border-box;
        background: var(--background);
        border: 1px solid var(--distant);
        border-radius: 4px;
        padding: 0.25rem 0.5rem;
        font-size: var(--small-text);
        font-family: inherit;
        color: var(--text);
        outline: none;

        &:focus {
          border-color: var(--primary);
        }

        &::placeholder {
          color: var(--text-secondary);
        }
      }
    }

    .tag-combobox {
      position: relative;
    }

    .tag-filter-chips {
      display: flex;
      flex-wrap: wrap;
      gap: 0.25rem;
      margin-top: 0.25rem;
    }
  }

  @media (max-width: 600px) {
    > div {
      width: 200px;
    }

    .filter-controls {
      grid-template-columns: 1fr;
      gap: 0.5rem;
    }
  }
}

.tag-suggestions {
  position: absolute;
  top: calc(100% + 2px);
  left: 0;
  right: 0;
  z-index: 10;
  box-sizing: border-box;
  margin: 0;
  padding: 0.25rem;
  list-style: none;
  max-height: 10rem;
  overflow-y: auto;
  background: var(--surface);
  border: 1px solid var(--distant);
  border-radius: 4px;
  box-shadow: 0 2px 6px rgba(0, 0, 0, 0.4);
  font-size: var(--small-text);

  li {
    padding: 0.25rem 0.5rem;
    color: var(--text);
    cursor: pointer;
    text-align: left;
    border-radius: 4px;

    &.active {
      background: var(--primary);
      color: var(--background);
    }
  }

  &.empty {
    color: var(--text-secondary);
    text-align: left;
    padding: 0.5rem;
  }
}

.loading {
  text-align: center;
  padding: 2rem;
  font-size: var(--base-text);
  color: var(--text-secondary);
}

.end-message {
  text-align: center;
  padding: 2rem;
  font-size: var(--base-text);
  color: var(--text-secondary);
  font-style: italic;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin: 1rem 0;
  h2 {
    margin: 0;
  }
}

.section-header-with-filter {
  justify-content: space-between;
  align-items: center;
  flex-wrap: wrap;
  margin: 0.5rem 0;
}

.section-title-group {
  display: flex;
  align-items: center;
  gap: 0.5rem;
}

.section-title {
  @include color-text-stroke(var(--text), 6px);
  color: var(--background);
  display: flex;
  align-items: center;
  gap: 0.5rem;
  margin-bottom: 0.75rem;
}
</style>
