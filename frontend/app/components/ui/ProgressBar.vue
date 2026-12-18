<template>
  <div
    ref="root"
    class="progress-bar"
    :style="{ height: `${height}px` }"
    role="progressbar"
    :aria-label="label"
    :aria-valuemin="0"
    :aria-valuemax="max"
    :aria-valuenow="clampedValue"
  >
    <div
      class="track"
      :style="{
        left: `${trackStart}px`,
        width: `${width - trackStart}px`,
        height: `${thickness}px`,
        background: trackBackground,
        backgroundSize: `${width}px 100%`,
        backgroundPosition: 'right center',
      }"
    ></div>
    <svg
      v-if="width > 0 && clampedValue > 0"
      class="wave"
      :width="width"
      :height="height"
      :viewBox="`0 0 ${width} ${height}`"
      aria-hidden="true"
    >
      <path
        :d="path"
        fill="none"
        :stroke="color"
        :stroke-width="thickness"
        stroke-linecap="round"
      />
    </svg>
  </div>
</template>

<script setup lang="ts">
// Inspired by Material 3 Expressive's seekbar and adapted from https://github.com/matraic/m3e
const props = withDefaults(
  defineProps<{
    label: string;
    value: number;
    max?: number;
    color?: string;
    trackBackground?: string;
    thickness?: number;
    amplitude?: number;
    wavelength?: number;
    waveDuration?: number;
    flattenDuration?: number;
    animated?: boolean;
  }>(),
  {
    max: 100,
    color: "var(--theme-color)",
    trackBackground: "var(--text-secondary)",
    thickness: 4,
    amplitude: 4,
    wavelength: 24,
    waveDuration: 1,
    flattenDuration: 0.2,
    animated: true,
  },
);

const root = ref<HTMLElement | null>(null);
const width = ref(0);
const phase = ref(0);
const clampedValue = computed(() => {
  if (!Number.isFinite(props.value))
    throw new RangeError("ProgressBar value must be finite");
  if (!Number.isFinite(props.max) || props.max <= 0)
    throw new RangeError("ProgressBar max must be positive");
  if (!Number.isFinite(props.thickness) || props.thickness <= 0)
    throw new RangeError("ProgressBar thickness must be positive");
  if (!Number.isFinite(props.amplitude) || props.amplitude < 0)
    throw new RangeError("ProgressBar amplitude must be non-negative");
  if (!Number.isFinite(props.wavelength) || props.wavelength <= 0)
    throw new RangeError("ProgressBar wavelength must be positive");
  if (!Number.isFinite(props.waveDuration) || props.waveDuration <= 0)
    throw new RangeError("ProgressBar waveDuration must be positive");
  if (!Number.isFinite(props.flattenDuration) || props.flattenDuration <= 0)
    throw new RangeError("ProgressBar flattenDuration must be positive");
  return Math.min(props.max, Math.max(0, props.value));
});
const percentage = computed(() => (clampedValue.value / props.max) * 100);
const trackStart = computed(() =>
  Math.min(
    width.value,
    (width.value * percentage.value) / 100 +
      (clampedValue.value > 0 ? props.thickness : 0),
  ),
);
const height = computed(() => props.thickness + props.amplitude * 2);
const wavy = computed(() => props.animated);
const targetAmplitude = computed(() => (wavy.value ? props.amplitude : 0));
const currentAmplitude = ref(0);
const path = computed(() => {
  const activeWidth = (width.value * percentage.value) / 100;
  const start = Math.min(props.thickness / 2, activeWidth / 2);
  const end = activeWidth - start - props.thickness / 2 - 3;
  const center = height.value / 2;
  const frequency = (2 * Math.PI) / props.wavelength;
  const y = (x: number) =>
    center + currentAmplitude.value * Math.sin(x * frequency + phase.value);
  const slope = (x: number) =>
    currentAmplitude.value * frequency * Math.cos(x * frequency + phase.value);
  const segments = [`M ${start} ${y(start)}`];

  if (end === start) return `${segments[0]} L ${end} ${y(end)}`;

  const count = Math.ceil((end - start) / (props.wavelength / 4));
  for (let i = 0; i < count; i++) {
    const x1 = start + ((end - start) * i) / count;
    const x2 = start + ((end - start) * (i + 1)) / count;
    const dx = (x2 - x1) / 3;
    segments.push(
      `C ${x1 + dx} ${y(x1) + slope(x1) * dx} ${x2 - dx} ${y(x2) - slope(x2) * dx} ${x2} ${y(x2)}`,
    );
  }

  return segments.join(" ");
});

let observer: ResizeObserver | undefined;
let motionPreference: MediaQueryList | undefined;
let frame: number | undefined;
let previousTime: number | undefined;
let transitionStart: number | undefined;
let transitionFrom = 0;
let transitionTarget = 0;

function animate(time: number) {
  if (previousTime !== undefined && wavy.value) {
    phase.value =
      (phase.value -
        ((time - previousTime) * 2 * Math.PI) / (props.waveDuration * 1000)) %
      (2 * Math.PI);
  }
  previousTime = time;

  if (currentAmplitude.value !== transitionTarget) {
    transitionStart ??= time;
    const duration =
      transitionTarget < transitionFrom ? props.flattenDuration * 1000 : 500;
    const progress = Math.min((time - transitionStart) / duration, 1);
    const eased = progress * progress * (3 - 2 * progress);
    currentAmplitude.value =
      transitionFrom + (transitionTarget - transitionFrom) * eased;
  }

  frame =
    wavy.value || currentAmplitude.value !== transitionTarget
      ? requestAnimationFrame(animate)
      : undefined;
}

function syncAnimation() {
  if (frame !== undefined) cancelAnimationFrame(frame);
  frame = undefined;
  previousTime = undefined;
  transitionStart = undefined;
  transitionFrom = currentAmplitude.value;
  transitionTarget = targetAmplitude.value;
  if (motionPreference?.matches) {
    currentAmplitude.value = transitionTarget;
  } else if (wavy.value || currentAmplitude.value !== transitionTarget) {
    frame = requestAnimationFrame(animate);
  }
}

watch([() => props.animated, targetAmplitude], syncAnimation);
onMounted(() => {
  if (!root.value) return;
  observer = new ResizeObserver(([entry]) => {
    if (entry) width.value = entry.contentRect.width;
  });
  observer.observe(root.value);
  motionPreference = window.matchMedia("(prefers-reduced-motion: reduce)");
  motionPreference.addEventListener("change", syncAnimation);
  currentAmplitude.value = targetAmplitude.value;
  syncAnimation();
});
onBeforeUnmount(() => {
  observer?.disconnect();
  motionPreference?.removeEventListener("change", syncAnimation);
  if (frame !== undefined) cancelAnimationFrame(frame);
});
</script>

<style scoped>
.progress-bar {
  position: relative;
  width: 100%;
}

.track,
.wave {
  position: absolute;
  top: 50%;
  left: 0;
  transform: translateY(-50%);
}

.track {
  border-radius: 9999px;
}

.wave {
  display: block;
  max-width: none;
}
</style>
