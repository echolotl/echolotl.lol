<template>
  <div class="weather-search-page">
    <div class="search-bar">
      <div
        class="search-input-wrapper"
        :style="{ filter: filterUrl }"
        :data-loading="loading"
      >
        <Icon class="search-icon" icon="search" size="2lh" />
        <input v-model="query" type="text" placeholder="Enter location..." />
      </div>
      <p
        class="text-secondary"
        style="
          max-width: 600px;
          margin: 0 auto;
          text-align: right;
          margin-top: 12px;
          padding-left: 24px;
        "
      >
        Search provided by OpenStreetMap Nominatim
      </p>
    </div>
    <div class="search-section results" v-if="cityResults.length && !loading">
      <div class="search-section-header lotl-font">
        <Icon icon="location_pin" size="1.2lh" /> Search Results
      </div>
      <ul>
        <li v-for="result in cityResults" :key="result.id">
          <NuxtLink
            class="lotl-font link"
            :href="`/weather/${result.lat},${result.lon}`"
            @click="addRecentPlace(result)"
            >{{ prettyAddress(result.address) }}</NuxtLink
          >
        </li>
      </ul>
    </div>
    <div
      class="search-section"
      v-else-if="!cityResults.length && !loading && query.trim()"
    >
      <div class="search-section-header lotl-font">
        <Icon icon="location_pin" size="1.2lh" /> No location found! Try a
        different query.
      </div>
    </div>
    <div class="search-section" v-else-if="loading">
      <div class="search-section-header lotl-font">
        <Icon icon="loading-alt" size="1.2lh" />Loading...
      </div>
    </div>
    <div class="search-section" v-if="recentPlaces.length">
      <div class="search-section-header lotl-font">
        <Icon icon="time" size="1.2lh" /> Recent Places
      </div>
      <ul>
        <li v-for="place in recentPlaces" :key="`${place.lat},${place.lon}`">
          <NuxtLink
            class="lotl-font link"
            :href="`/weather/${place.lat},${place.lon}`"
            >{{ prettyAddress(place.address) }}</NuxtLink
          >
        </li>
      </ul>
    </div>
    <div class="search-section">
      <button class="location-button lotl-font" @click="userLocation">
        <template v-if="locationLoading">
          <Icon icon="loading-alt" size="1.2lh" /> Waiting for location...
        </template>
        <template v-else>
          <Icon icon="location" size="1.2lh" /> Use my location
        </template>
      </button>
    </div>
  </div>
</template>

<style scoped>
.weather-search-page {
  margin: 0 auto;
  margin-top: 64px;
  padding: 2rem;
  max-width: 1200px;
  min-height: 80vh;
  justify-content: center;
}

.search-bar {
  width: 100%;
}

.loading {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 0.25rem;
  margin-top: 1rem;
}

.search-input-wrapper {
  position: relative;
  width: 100%;
  max-width: 600px;
  margin: 0 auto;

  &[data-loading="true"] > input {
    background: radial-gradient(at bottom, var(--primary), var(--surface) 25%);
    background-size: 200% 200%;
    animation: loading 1.5s linear infinite;
  }

  > input {
    padding: 0.75rem;
    font-size: 1rem;
    width: 100%;
    display: block;
    border: none;
    outline: none;
    background: radial-gradient(at bottom, var(--surface), var(--surface) 25%);
    border-radius: 12px;
    font-family: inherit;
    color: inherit;
  }
}

.search-icon {
  position: absolute;
  top: 0;
  left: -24px;
  transform: translateY(-50%);
}

.location-button {
  background: none;
  color: var(--blue);
  border: none;
  padding: 0;
  display: flex;
  gap: 0.3rem;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
}

.search-section-header {
  display: flex;
  align-items: center;
  gap: 0.4rem;
  font-weight: bold;
  font-size: 0.875rem;
  color: var(--text-secondary);
  margin-bottom: 0.75rem;
}
.search-section {
  max-width: 600px;
  margin: 0 auto;
}

.search-section > ul {
  list-style: none;
  padding: 0;
  margin: 0;
}

.search-section > ul > li {
  margin-bottom: 0.5rem;
  color: var(--primary);
}

@keyframes loading {
  0% {
    background-position: -50% 50%;
  }
  100% {
    background-position: 150% 50%;
  }
}
</style>

<script setup lang="ts">
import {
  prettyAddress,
  search,
  type NominatimLocationResponse,
  getRecentPlaces,
  addRecentPlace,
  reverse,
  type NominatimStoredPlace,
} from "@/utils/weather/nominatim";
import { debounce } from "@echolotl/utils";
import Icon from "~/components/ui/Icon.vue";
const query = ref("");
const results = ref<NominatimLocationResponse[]>([]);
const loading = ref(false);
const locationLoading = ref(false);
const cityResults = computed(() => {
  const seen = new Set<string>();
  return results.value.filter((result) => {
    const { city, town, village, municipality } = result.address;
    if (!(city || town || village || municipality)) return false;

    const label = prettyAddress(result.address).toLocaleLowerCase();
    if (seen.has(label)) return false;
    seen.add(label);
    return true;
  });
});
const debouncedSearch = debounce(async (value: string) => {
  results.value = value ? await search(value) : [];
  loading.value = false;
}, 300);
const recentPlaces = ref<NominatimStoredPlace[]>([]);
const { url: filterUrl } = useSketchFilter({ color: "var(--surface)" });

watch(query, (value) => {
  loading.value = true;
  debouncedSearch(value);
});
onScopeDispose(debouncedSearch.cancel);
onMounted(() => {
  recentPlaces.value = getRecentPlaces();
});

function userLocation() {
  if (!navigator.geolocation) return;
  locationLoading.value = true;
  navigator.geolocation.getCurrentPosition(
    async (position) => {
      const { latitude, longitude } = position.coords;
      locationLoading.value = false;
      const location = await reverse(latitude, longitude);
      addRecentPlace(location);
      navigateTo(`/weather/${latitude},${longitude}`);
    },
    (error) => {
      console.error(error);
      locationLoading.value = false;
    },
  );
}
</script>
