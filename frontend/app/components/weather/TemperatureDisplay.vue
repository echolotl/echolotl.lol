<template>
  <div class="temperature-display">
    <template v-for="(glyph, index) in temperatureGlyphs" :key="index">
      <button
        v-if="index === temperatureGlyphs.length - 1"
        class="unit"
        type="button"
        :aria-label="`${degree} degrees ${unit === 'C' ? 'Celsius' : 'Fahrenheit'}; switch to ${unit === 'C' ? 'Fahrenheit' : 'Celsius'}`"
        @click="emit('unitchange', unit === 'C' ? 'F' : 'C')"
      >
        <span :class="{ glyph: glyph.style }" :style="glyph.style">{{
          glyph.style ? "" : glyph.character
        }}</span>
      </button>
      <span
        v-else
        aria-hidden="true"
        :class="{ glyph: glyph.style }"
        :style="glyph.style"
        >{{ glyph.style ? "" : glyph.character }}</span
      >
    </template>
  </div>
</template>

<script setup lang="ts">
import { computed, type CSSProperties } from "vue";

interface Props {
  degree: string;
  unit: "C" | "F";
}

const props = defineProps<Props>();
const emit = defineEmits<{
  unitchange: [unit: "C" | "F"];
}>();

class TemperatureDisplayFont {
  static font = {
    imagePath: "/images/fonts/weathernums.webp",
    characterWidth: 128,
    characterHeight: 128,
    spritesheetColumns: 15,
    spritesheetRows: 1,
    characters: "1234567890FC°.-",
    characterBounds: {
      "0": {
        left: 31,
        top: 8,
        width: 69,
        height: 105,
        baselineOffset: 0,
      },
      "1": {
        left: 27,
        top: 18,
        width: 84,
        height: 97,
        baselineOffset: 0,
      },
      "2": {
        left: 18,
        top: 17,
        width: 85,
        height: 90,
        baselineOffset: 0,
      },
      "3": {
        left: 29,
        top: 18,
        width: 59,
        height: 99,
        baselineOffset: 0,
      },
      "4": {
        left: 25,
        top: 12,
        width: 70,
        height: 100,
        baselineOffset: 0,
      },
      "5": {
        left: 26,
        top: 14,
        width: 74,
        height: 96,
        baselineOffset: 0,
      },
      "6": {
        left: 22,
        top: 15,
        width: 67,
        height: 96,
        baselineOffset: 0,
      },
      "7": {
        left: 29,
        top: 10,
        width: 65,
        height: 104,
        baselineOffset: 0,
      },
      "8": {
        left: 29,
        top: 13,
        width: 60,
        height: 110,
        baselineOffset: 0,
      },
      "9": {
        left: 35,
        top: 10,
        width: 65,
        height: 102,
        baselineOffset: 0,
      },
      " ": {
        left: 0,
        top: 0,
        width: 16,
        height: 64,
        baselineOffset: 0,
      },
      F: {
        left: 3,
        top: 6,
        width: 42,
        height: 47,
        baselineOffset: -32,
      },
      C: {
        left: 4,
        top: 8,
        width: 42,
        height: 46,
        baselineOffset: -38,
      },
      "°": {
        left: 6,
        top: 4,
        width: 29,
        height: 28,
        baselineOffset: -64,
      },
      ".": {
        left: 9,
        top: 105,
        width: 16,
        height: 17,
        baselineOffset: 32,
      },
      "-": {
        left: 25,
        top: 57,
        width: 85,
        height: 18,
        baselineOffset: -32,
      },
    },
    kerningPairs: {
      "11": -10,
      "14": -20,
      "17": -14,
      "19": -20,
      "23": -4,
      "24": -8,
      "25": -8,
      "41": -10,
      "42": -10,
      "43": -6,
      "69": -6,
      "70": -8,
      "71": -15,
      "72": -17,
      "73": -10,
      "76": -8,
      "77": -7,
      "91": -10,
      "92": -10,
      "-1": -10,
      "7.": -24,
      "1°": -16,
    },
  };
}

const font = TemperatureDisplayFont.font;
const bounds: Record<
  string,
  {
    left: number;
    top: number;
    width: number;
    height: number;
    baselineOffset: number;
  }
> = font.characterBounds;
const kerningPairs: Record<string, number> = font.kerningPairs;

function getGlyphs(text: string) {
  const characters = Array.from(text);
  return characters.map((character, index) => {
    const characterBounds = bounds[character];
    const spriteIndex = font.characters.indexOf(character);
    if (!characterBounds || (spriteIndex < 0 && character !== " ")) {
      return { character, style: undefined };
    }

    const style: CSSProperties = {
      width: `${characterBounds.width}px`,
      height: `${characterBounds.height}px`,
      top: `${characterBounds.baselineOffset}px`,
      marginLeft: `${kerningPairs[(characters[index - 1] ?? "") + character] ?? 0}px`,
    };
    if (spriteIndex >= 0) {
      style.maskImage = `url("${font.imagePath}")`;
      style.maskSize = `${font.characterWidth * font.spritesheetColumns}px ${font.characterHeight * font.spritesheetRows}px`;
      style.maskPosition = `-${spriteIndex * font.characterWidth + characterBounds.left}px -${characterBounds.top}px`;
    }
    return { character, style };
  });
}

const temperatureGlyphs = computed(() =>
  getGlyphs(`${props.degree}°${props.unit}`),
);
</script>

<style scoped>
.temperature-display {
  display: inline-flex;
  align-items: flex-end;
}

.unit {
  display: inline-flex;
  padding: 0;
  border: 0;
  background: none;
  color: inherit;
  cursor: pointer;
}

.glyph {
  position: relative;
  flex: none;
  mask-repeat: no-repeat;
  background-color: currentColor;
}
</style>
