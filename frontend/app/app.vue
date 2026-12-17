<template>
  <div>
    <NuxtLayout>
      <NuxtRouteAnnouncer />
      <NuxtPage />
    </NuxtLayout>
    <AudioPlayer />
    <ClientOnly>
      <svg class="sr-only" xmlns="http://www.w3.org/2000/svg">
        <defs>
          <filter id="tiled">
            <feFlood
              x="0"
              y="0"
              width="1"
              height="1"
              flood-color="white"
            ></feFlood>
            <feComposite width="8" height="8" operator="over"></feComposite>
            <feTile result="a"></feTile>
            <feComposite in="SourceGraphic" in2="a" operator="in"></feComposite>
            <feMorphology operator="dilate" radius="4"></feMorphology>
          </filter>
        </defs>
      </svg>
      <SketchFilterHost />
    </ClientOnly>
  </div>
</template>

<script setup lang="ts">
import { useAuth } from "~/composables/useAuth";
import SketchFilterHost from "~/components/ui/SketchFilterHost.vue";
import AudioPlayer from "~/components/layout/AudioPlayer.vue";

const { fetchUser } = useAuth();

onMounted(() => {
  fetchUser();
});

useHead({
  meta: [{ name: "text-scale", content: "scale" }],
  script: [
    {
      src: "/script.js",
      "data-website-id": "77e4ea44-c716-4370-822b-c56b37406967",
      "data-host-url": "https://umami.echolotl.lol",
      defer: true,
    },
  ],
});
</script>
