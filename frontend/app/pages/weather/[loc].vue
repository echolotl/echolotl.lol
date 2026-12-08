<template>
  <div ref="weatherPage" class="weather-page">
    <canvas ref="weatherBanner" width="0" height="600" style="width: 100%; height: 600px"></canvas>
  </div>
</template>
<script setup lang="ts">
import { ref, onMounted, onUnmounted } from "vue";
import { Sprite, WeatherScene } from "@/utils/weather";

const weatherPage = ref<HTMLElement | null>(null);
const weatherBanner = ref<HTMLCanvasElement | null>(null);
let scene: WeatherScene | null = null;
let resizeObserver: ResizeObserver | undefined;
let bannerWidth = 0;
const bannerHeight = 600;

// DEBUG!!!!
function handleKeyDown(event: KeyboardEvent) {
  if (!scene) return;
  const directions: Record<string, [number, number]> = {
    ArrowRight: [10, 0],
    ArrowLeft: [-10, 0],
    ArrowDown: [0, 10],
    ArrowUp: [0, -10],
  };
  const direction = directions[event.key];
  if (!direction) return;

  if (
    event.target instanceof HTMLElement &&
    (event.target.isContentEditable ||
      ["INPUT", "SELECT", "TEXTAREA"].includes(event.target.tagName))
  ) {
    return;
  }

  event.preventDefault();
  scene.camera.position.x += direction[0];
  scene.camera.position.y += direction[1];
}

onMounted(() => {
  window.addEventListener("keydown", handleKeyDown);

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
      scene = new WeatherScene();
      const testSprite = new Sprite();
      testSprite.loadGraphic("/images/anonymous/mino.webp");
      testSprite.antialiasing = false;
      testSprite.scale = { x: 0.25, y: 0.25 };
      scene.add(testSprite);
      const render = () => {
        if (!scene) return;
        const dpr = window.devicePixelRatio || 1;
        const width = Math.round(bannerWidth * dpr);
        const height = Math.round(bannerHeight * dpr);
        if (canvas.width !== width) canvas.width = width;
        if (canvas.height !== height) canvas.height = height;
        ctx.setTransform(1, 0, 0, 1, 0, 0);
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        scene.draw(ctx, bannerWidth, bannerHeight);
        requestAnimationFrame(render);
      };
      render();
    }
  }
});

onUnmounted(() => {
  window.removeEventListener("keydown", handleKeyDown);
  resizeObserver?.disconnect();
  scene = null;
});
</script>
