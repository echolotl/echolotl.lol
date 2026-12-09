<template>
  <div ref="weatherPage" class="weather-page">
    <div class="weather-banner-container">
      <div class="banner-overlay">
        <div class="banner-content left" :style="{ filter: filterUrl }">
          <div class="lotl-font location-title">
            <template v-if="nominatimLoading"
              ><Icon icon="loading-alt" /> Loading...
            </template>

            <template v-else>
              <Icon icon="location_pin" />
              {{ address ? prettyAddress(address) : "" }}
            </template>
          </div>
          <template v-if="!openmeteoLoading">
            <div class="info-section">
              <img
                v-if="weather"
                class="current-weather-icon"
                :src="
                  weatherCodeToLargeIconUrl(
                    weather.current.weatherCode,
                    isWeatherNight(weather.current.time),
                  )
                "
                alt=""
              />
              <TemperatureDisplay
                :degree="formatTemperature(weather?.current.temperature)"
                :unit="unit"
                @unitchange="handleUnitChange"
              />
            </div>
            <div class="info-section lotl-font">
              {{ formatWeatherCode(weather?.current.weatherCode ?? 481) }}
            </div>
            <div class="info-section temp">
              <div>
                <span style="color: var(--text-secondary)">Feels like </span>
                <span class="lotl-font"
                  >{{
                    formatTemperature(weather?.current.apparentTemperature)
                  }}&deg;</span
                >
              </div>
              <div>
                <span style="color: var(--text-secondary)">&uparrow; </span>
                <span class="lotl-font" style="color: var(--orange)"
                  >{{
                    formatTemperature(weather?.daily.temperatureMax[0])
                  }}&deg;</span
                >
              </div>
              <div>
                <span style="color: var(--text-secondary)">&downarrow; </span>
                <span class="lotl-font" style="color: var(--blue)"
                  >{{
                    formatTemperature(weather?.daily.temperatureMin[0])
                  }}&deg;</span
                >
              </div>
            </div>
            <div class="info-section precipitation">
              <div style="display: flex; align-items: center; gap: 4px">
                <span
                  :style="{
                    color: `color-mix(in oklab, var(--text-secondary), var(--blue) ${weather?.daily.precipitationProbabilityMax[0] ?? 0}%)`,
                  }"
                  ><Icon icon="droplet" size="1lh"
                /></span>
                <span
                  class="lotl-font"
                  title="Maximum hourly precipitation probability today"
                  >{{
                    formatPrecipitationProbability(
                      weather?.daily.precipitationProbabilityMax[0],
                    )
                  }}%</span
                >
                <span
                  style="
                    color: var(--text-secondary);
                    font-size: var(--small-text);
                    margin-left: 4px;
                  "
                  ><span class="lotl-font" title="Total precipitation today">{{
                    formatPrecipitation(weather?.daily.precipitationSum[0])
                  }}</span></span
                >
              </div>
            </div>
          </template>
        </div>
        <div class="banner-content right">
          <div class="widget">hello</div>
          <div class="widget">hello</div>
        </div>
      </div>

      <canvas
        ref="weatherBanner"
        width="0"
        height="600"
        style="width: 100%; height: 600px"
      ></canvas>
    </div>
  </div>
</template>
<script setup lang="ts">
import {
  getWeather,
  setTemperatureUnit,
  getTemperatureUnit,
  weatherCodeToLargeIconUrl,
  type WeatherResponse,
  formatWeatherCode,
} from "~/utils/weather/openmeteo";
import { prettyAddress } from "~/utils/weather/nominatim";
import { ref, onMounted, onUnmounted } from "vue";
import type { WeatherScene } from "@/utils/weather";
import { createWeatherScene } from "~/utils/weather/scenes";
import TemperatureDisplay from "~/components/weather/TemperatureDisplay.vue";
import Icon from "~/components/ui/Icon.vue";
import { reverse, type NominatimAddress } from "~/utils/weather/nominatim";
import { celsiusToFahrenheit } from "@echolotl/utils";

const weatherPage = ref<HTMLElement | null>(null);
const weatherBanner = ref<HTMLCanvasElement | null>(null);
let scene: WeatherScene | null = null;
let disposed = false;
let resizeObserver: ResizeObserver | undefined;
let bannerWidth = 0;
const BANNER_HEIGHT = 600;
const { url: filterUrl } = useSketchFilter({ color: "var(--background)" });

const unit = ref<"F" | "C">("C");

const route = useRoute();

const nominatimLoading = ref(true);
const openmeteoLoading = ref(false);

const address = ref<NominatimAddress | null>(null);
const weather = ref<WeatherResponse | null>(null);

onMounted(() => {
  unit.value = getTemperatureUnit();
  // Setup the resize observer for the weather page container
  if (weatherPage.value && weatherBanner.value) {
    resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry) return;
      bannerWidth = entry.contentRect.width;
    });
    resizeObserver.observe(weatherPage.value);
  }

  if (weatherBanner.value) {
    const canvas = weatherBanner.value;
    const ctx = canvas.getContext("2d");
    if (ctx) {
      const render = () => {
        if (disposed) return;
        const dpr = window.devicePixelRatio || 1;
        const width = Math.round(bannerWidth * dpr);
        const height = Math.round(BANNER_HEIGHT * dpr);
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        scene?.draw(ctx, bannerWidth, BANNER_HEIGHT);
        requestAnimationFrame(render);
      };
      render();
    }
  }

  fetchWeatherData();
});

async function fetchWeatherData() {
  const loc = route.params.loc as string;
  const [lat, lon] = loc.split(",").map(Number);
  nominatimLoading.value = true;
  Promise.all([
    reverse(lat || 0, lon || 0)
      .then((location) => {
        address.value = location.address;
      })
      .finally(() => {
        nominatimLoading.value = false;
      }),
    getWeather(lat || 0, lon || 0)
      .then(async (data) => {
        weather.value = data;
        const next = await createWeatherScene(
          data.current.weatherCode,
          data.current.time,
        );
        if (!disposed) scene = next;
      })
      .finally(() => {
        openmeteoLoading.value = false;
      }),
  ]);
}

function formatTemperature(temp: number | null | undefined) {
  if (temp == null || !Number.isFinite(temp)) return "--";
  return unit.value === "F"
    ? celsiusToFahrenheit(temp).toFixed(0)
    : temp.toFixed(1);
}

function formatPrecipitationProbability(probability: number | undefined) {
  return probability == null || !Number.isFinite(probability)
    ? "--"
    : probability.toFixed(0);
}

function formatPrecipitation(amount: number | undefined) {
  const value =
    amount == null || !Number.isFinite(amount)
      ? "--"
      : unit.value === "F"
        ? (amount / 25.4).toFixed(2)
        : amount.toFixed(1);
  return unit.value === "F" ? `${value}"` : `${value} mm`;
}

function isWeatherNight(date: Date) {
  const hour = date.getUTCHours();
  return hour < 6 || hour >= 18;
}

function handleUnitChange(newUnit: "C" | "F") {
  unit.value = newUnit;
  setTemperatureUnit(newUnit);
}

onUnmounted(() => {
  disposed = true;
  resizeObserver?.disconnect();
  scene = null;
});
</script>
<style scoped>
.weather-page {
  width: 100%;
  min-height: 100vh;
}

.weather-banner-container {
  position: relative;
  width: 100%;
  height: 600px;
  &::before {
    content: "";
    position: absolute;
    top: 0;
    left: 0;
    width: 100%;
    height: 100%;
    background: linear-gradient(
      to top in oklab,
      rgba(from var(--orange) r g b / 0.25),
      rgba(from var(--primary) r g b / 0.25),
      transparent 75%
    );
    mask-image: url("/images/characters/nae/texture.png");
    mask-size: 64px;
  }
  &::after {
    content: "";
    position: absolute;
    display: block;
    clear: both;
    mask-image: url("/images/sketch_divider.webp");
    mask-repeat: repeat-x;
    mask-position: center;
    mask-size: contain;
    background-color: var(--background);
    width: 100%;
    height: 16px;
    bottom: 0;
    transform: scaleY(-1);
    left: 0;
    transition: background-color 0.2s ease;
  }
}

.banner-overlay {
  display: flex;
  justify-content: center;
  margin: 0 auto;
  align-items: flex-start;
  position: absolute;
  top: 96px;
  bottom: 16px;
  left: 0;
  right: 0;
  width: 100%;
  max-width: 1184px;

  .banner-content {
    width: 50%;

    &.right {
      padding-bottom: 32px;
      display: grid;
      align-self: stretch;
      grid-template-columns: 1fr;
      grid-template-rows: repeat(2, minmax(0, 1fr));
      gap: 32px;
      .widget {
        width: 100%;
        background: linear-gradient(
          to bottom,
          rgba(from var(--background) r g b / 0.5),
          rgba(from var(--primary) r g b / 0.15)
        );
        backdrop-filter: blur(2px);
        padding: 16px;
        border-radius: 16px;
        position: relative;
        isolation: isolate;
        box-shadow: inset 0 0 12px 2px rgba(255, 255, 255, 0.15);
        border-top: 1px solid rgba(255, 255, 255, 0.3);
      }
    }
  }
}

.location-title {
  display: flex;
  align-items: center;
  gap: 6px;
  font-size: 1.25rem;
  color: var(--text);
  margin-bottom: 16px;
}
.info-section {
  display: flex;
  flex-direction: row;
  margin-top: 8px;
  > * {
    display: flex;
    align-items: center;
    gap: 4px;
  }
  &.temp > *:first-child::after {
    content: "•";
    display: inline-block;
    width: 16px;
    text-align: center;
  }
}

.current-weather-icon {
  width: 128px;
  height: 128px;
  object-fit: contain;
  image-rendering: pixelated;
  margin-right: 8px;
}
</style>
