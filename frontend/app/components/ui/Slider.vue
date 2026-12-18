<template>
  <div
    class="slider"
    :class="{ vertical, 'pointer-focus': usingPointer, circle: circle }"
    role="slider"
    tabindex="0"
    :aria-label="label"
    :aria-valuemin="min"
    :aria-valuemax="max"
    :aria-valuenow="model"
    :aria-orientation="vertical ? 'vertical' : 'horizontal'"
    @blur="usingPointer = false"
    @pointerdown="handlePointerDown"
    @pointermove="handlePointerMove"
    @pointerup="handlePointerUp"
    @pointercancel="handlePointerUp"
    @lostpointercapture="handlePointerUp"
    @dragstart.prevent
    @keydown="handleKeydown"
  >
    <div class="track" :style="{ background: trackBackground }">
      <div class="track-content"><slot name="track"></slot></div>
    </div>
    <div
      class="thumb"
      :style="{
        [vertical ? 'bottom' : 'left']: percentage + '%',
        background: thumbColor,
        border: '2px solid ' + thumbBorderColor,
      }"
    ></div>
  </div>
</template>

<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    label: string;
    min?: number;
    max?: number;
    step?: number;
    vertical?: boolean;
    circle?: boolean;
    trackBackground?: string;
    thumbBorderColor?: string;
    thumbColor?: string;
  }>(),
  {
    min: 0,
    max: 1,
    vertical: false,
    circle: false,
    trackBackground: "var(--text-secondary)",
    thumbBorderColor: "transparent",
    thumbColor: "var(--theme-color)",
  },
);

const model = defineModel<number>({ required: true });
const percentage = computed(
  () => ((model.value - props.min) / (props.max - props.min)) * 100,
);
const usingPointer = ref(false);
let heldPointerId: number | null = null;

function setValue(value: number) {
  model.value = Math.min(props.max, Math.max(props.min, value));
}

function updateFromPointer(event: PointerEvent) {
  const rect = (event.currentTarget as HTMLElement).getBoundingClientRect();
  const fraction = props.vertical
    ? (rect.bottom - event.clientY) / rect.height
    : (event.clientX - rect.left) / rect.width;
  let value = props.min + fraction * (props.max - props.min);
  if (props.step) {
    value =
      props.min + Math.round((value - props.min) / props.step) * props.step;
    value = Number(value.toFixed(10));
  }
  setValue(value);
}

function handlePointerDown(event: PointerEvent) {
  usingPointer.value = true;
  heldPointerId = event.pointerId;
  (event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
  updateFromPointer(event);
}

function handlePointerMove(event: PointerEvent) {
  if (heldPointerId === event.pointerId) updateFromPointer(event);
}

function handlePointerUp(event: PointerEvent) {
  if (heldPointerId === event.pointerId) heldPointerId = null;
}

function handleKeydown(event: KeyboardEvent) {
  usingPointer.value = false;
  const step =
    (props.step ?? (props.max - props.min) / 100) * (event.shiftKey ? 10 : 1);
  switch (event.key) {
    case "ArrowLeft":
    case "ArrowDown":
      setValue(Number((model.value - step).toFixed(10)));
      break;
    case "ArrowRight":
    case "ArrowUp":
      setValue(Number((model.value + step).toFixed(10)));
      break;
    case "Home":
      setValue(props.min);
      break;
    case "End":
      setValue(props.max);
      break;
    default:
      return;
  }
  event.preventDefault();
}
</script>

<style scoped>
.slider {
  position: relative;
  flex-shrink: 0;
  width: 175px;
  height: 20px;
  touch-action: none;
  user-select: none;
  cursor: pointer;
}

.slider:focus:not(:focus-visible),
.slider.pointer-focus:focus {
  outline: none;
}

.track {
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  width: 100%;
  height: 6px;
  border-radius: 9999px;
}

.thumb {
  position: absolute;
  top: 50%;
  transform: translate(-50%, -50%);
  width: 8px;
  height: 24px;
  border-radius: 9999px;
  transition: border-color 0.2s ease;
}

.track-content {
  position: absolute;
  inset: 0;
  display: flex;
  align-items: center;
  pointer-events: none;
}

.vertical {
  width: 20px;
  height: 8rem;
}

.vertical .track {
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 6px;
  height: 100%;
}

.vertical .thumb {
  top: auto;
  left: 50%;
  transform: translate(-50%, 50%);
  width: 24px;
  height: 8px;
}

.circle .thumb {
  border-radius: 50%;
  height: 20px;
  width: 20px;
}
</style>
